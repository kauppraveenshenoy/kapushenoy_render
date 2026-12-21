/* ============================================================================
 * kapushenoy.com/arduino — Virtual ATmega328P Runtime & Arduino C++ Runner v3
 * Exports window.ArduinoEngine:
 *  - PWM_PINS, createBoardState, transpileSketch, compileSketch, createRunner
 *  - Backward-compatible with all 16 legacy sketches & arduino-sim.js
 *  - Supports bindCircuit(circuit), load/start/stop/pause/resume/step/reset,
 *    Serial RX (sendSerialInput) & Serial Plotter parsing
 * ============================================================================ */

window.ArduinoEngine = (function () {
  'use strict';

  const PWM_PINS = new Set([3, 5, 6, 9, 10, 11]);

  function createBoardState() {
    return {
      running: false,
      paused: false,
      stepCount: 0,
      startMs: 0,
      pinMode: new Array(20).fill('INPUT'),
      digitalOut: new Array(20).fill(0),
      digitalIn: new Array(20).fill(1),
      pwmOut: new Array(20).fill(-1),
      analogIn: new Array(6).fill(512),
      circuitDigitalIn: new Array(20).fill(null),
      circuitAnalogIn: new Array(6).fill(null),
      servoAngles: {},
      buzzerFreq: 0,
      buzzerPin: -1,
      // Stepper / Motor / Driver live state
      stepperSteps: 0,
      stepperDir: 1,
      ulnCoils: [0, 0, 0, 0],
      ulnAngle: 0,
      escUs: 1000,
      relayOn: false,
      // 16x2 LCD & 0.96" SSD1306 OLED virtual framebuffers
      lcdLines: ['Arduino UNO R3  ', 'Ready to Run... '],
      lcdCursor: { col: 0, row: 0 },
      oled: {
        title: 'SSD1306 I2C OLED',
        lines: ['Waiting for I2C...', 'SDA->A4  SCL->A5', ''],
        horizon: null
      },
      serialLog: [],
      serialRxBuffer: [],
      serialPlotSamples: [],
      serialPlotLabels: [],
      txBlinkUntil: 0,
      // Interactive Virtual Environment Sensors
      env: {
        buttonPressed: false,
        potVal: 560,
        distanceCm: 34,
        lightPct: 72,
        tempC: 29.0,
        humidityPct: 54,
        pirMotion: false,
        gasPpm: 160,
        imuPitch: 12,
        imuRoll: -8,
        motorDir: 1
      },
      scope: {
        pinA: 13,
        pinB: 9,
        samplesA: new Array(120).fill(0),
        samplesB: new Array(120).fill(0),
        analogTrace: new Array(120).fill(2.5)
      },
      lastError: null
    };
  }

  /* ---------- Token-Masked Arduino C++ -> Async JS Transpiler ---------- */
  const CPP_PRIMITIVES = '(?:unsigned\\s+|signed\\s+)?(?:void|int|long\\s+long|long|short|float|double|bool|boolean|byte|word|char|String|uint8_t|uint16_t|uint32_t|uint64_t|int8_t|int16_t|int32_t|int64_t|size_t)';
  const CPP_ARG_STRIP_RE = new RegExp('^(?:const\\s+)?' + CPP_PRIMITIVES + '\\s*(?:\\*+|&)?\\s*');
  const CPP_FN_RE = new RegExp('\\b(?:static\\s+|inline\\s+)?(?:const\\s+)?' + CPP_PRIMITIVES + '(?:\\s*\\*+)?\\s+([A-Za-z_]\\w*)\\s*\\(([^)]*)\\)((?:\\s|__ARD_TOK_\\d+__)*)\\{', 'g');
  const CPP_PROTO_RE = new RegExp('\\b(?:static\\s+|inline\\s+)?(?:const\\s+)?' + CPP_PRIMITIVES + '(?:\\s*\\*+)?\\s+([A-Za-z_]\\w*)\\s*\\(([^;{}()]*)\\)\\s*;', 'g');
  const CPP_PROTO_ARG_TYPE_RE = new RegExp('\\b' + CPP_PRIMITIVES + '\\b');
  const CPP_CHAR_STR_ARR_RE = /\b(const\s+)?(?:const\s+)?(?:unsigned\s+|signed\s+)?char\s+([A-Za-z_]\w*)\s*\[[^\]]*\]\s*=\s*((?:__ARD_TOK_\d+__\s*)+)/g;
  const CPP_CONST_ARR_RE = new RegExp('\\bconst\\s+(?:const\\s+)?' + CPP_PRIMITIVES + '\\s+([A-Za-z_]\\w*)\\s*\\[[^\\]]*\\]\\s*=\\s*((?:__ARD_TOK_\\d+__\\s*)*)\\{([^}]*)\\}', 'g');
  const CPP_VAR_ARR_RE = new RegExp('\\b' + CPP_PRIMITIVES + '\\s+([A-Za-z_]\\w*)\\s*\\[[^\\]]*\\]\\s*=\\s*((?:__ARD_TOK_\\d+__\\s*)*)\\{([^}]*)\\}', 'g');
  const CPP_UNINIT_ARR_RE = new RegExp('\\b' + CPP_PRIMITIVES + '\\s+([A-Za-z_]\\w*)\\s*\\[\\s*(\\d+)\\s*\\]\\s*;', 'g');
  const CPP_CONST_VAR_RE = new RegExp('\\bconst\\s+' + CPP_PRIMITIVES + '(?:\\s*(?:\\*+|&)(?:\\s*const)?\\s*|\\s+)(?=[A-Za-z_])', 'g');
  const CPP_LET_VAR_RE = new RegExp('\\b' + CPP_PRIMITIVES + '(?:\\s*(?:\\*+|&)\\s*|\\s+)(?=[A-Za-z_])', 'g');

  function replaceCppCasts(src) {
    const castPrefixRe = /\(\s*(?:(unsigned|signed)\s+)?(float|double|int|long\s+long|long|short|byte|word|char|String|uint8_t|uint16_t|uint32_t|uint64_t|int8_t|int16_t|int32_t|int64_t|size_t|bool|boolean)\s*\)\s*/g;
    let out = src;
    for (let pass = 0; pass < 4; pass++) {
      const matches = [];
      castPrefixRe.lastIndex = 0;
      let m;
      while ((m = castPrefixRe.exec(out)) !== null) {
        if (m.index > 0 && /[A-Za-z0-9_$]/.test(out[m.index - 1])) {
          const prefixSlice = out.slice(0, m.index);
          if (!/(?:^|[^A-Za-z0-9_$])(return|case|typeof|void|throw|await|delete|yield|else|do)$/.test(prefixSlice)) {
            continue;
          }
        }
        matches.push({
          index: m.index,
          lastIndex: castPrefixRe.lastIndex,
          sign: m[1] || '',
          typeName: m[2]
        });
      }
      if (!matches.length) break;

      let changed = false;
      for (let idx = matches.length - 1; idx >= 0; idx--) {
        const cur = matches[idx];
        const typeName = cur.typeName;
        const fnName = (typeName === 'String')
          ? 'String'
          : (typeName === 'char'
            ? (cur.sign === 'unsigned' ? '__ardCast.byte' : '__ardCast.char')
            : ((typeName === 'float' || typeName === 'double')
              ? 'Number'
              : ((typeName === 'bool' || typeName === 'boolean')
                ? 'Boolean'
                : (typeName === 'word'
                  ? '__ardCast.word'
                  : (typeName === 'byte' ? '__ardCast.byte' : 'Math.trunc')))));
        const pos = cur.lastIndex;
        const n = out.length;
        if (pos >= n) continue;

        let endPos = -1;
        if (out[pos] === '(') {
          let depth = 0;
          let j = pos;
          while (j < n) {
            if (out[j] === '(') depth++;
            else if (out[j] === ')') {
              depth--;
              if (depth === 0) {
                endPos = j + 1;
                break;
              }
            }
            j++;
          }
        } else {
          let j = pos;
          while (j < n && (out[j] === '+' || out[j] === '-' || out[j] === '!' || out[j] === '~' || /\s/.test(out[j]))) j++;
          if (j < n && out[j] === '(') {
            let depth = 0;
            while (j < n) {
              if (out[j] === '(') depth++;
              else if (out[j] === ')') {
                depth--;
                if (depth === 0) { endPos = j + 1; break; }
              }
              j++;
            }
          } else if (j < n && /[A-Za-z_$]/.test(out[j])) {
            while (j < n && /[A-Za-z0-9_$]/.test(out[j])) j++;
            while (j < n) {
              if (out[j] === '.') {
                j++;
                while (j < n && /[A-Za-z0-9_$]/.test(out[j])) j++;
              } else if (out[j] === '(' || out[j] === '[') {
                const open = out[j];
                const close = open === '(' ? ')' : ']';
                let depth = 0;
                while (j < n) {
                  if (out[j] === open) depth++;
                  else if (out[j] === close) {
                    depth--;
                    if (depth === 0) { j++; break; }
                  }
                  j++;
                }
                if (depth !== 0) { j = -1; break; }
              } else {
                break;
              }
            }
            if (j > pos) endPos = j;
          } else if (j < n && (/\d/.test(out[j]) || (out[j] === '.' && j + 1 < n && /\d/.test(out[j + 1])))) {
            if (out[j] === '0' && j + 1 < n && (out[j + 1] === 'x' || out[j + 1] === 'X')) {
              j += 2;
              while (j < n && /[0-9A-Fa-f]/.test(out[j])) j++;
            } else if (out[j] === '0' && j + 1 < n && (out[j + 1] === 'b' || out[j + 1] === 'B')) {
              j += 2;
              while (j < n && /[01]/.test(out[j])) j++;
            } else {
              while (j < n && /[\d.]/.test(out[j])) j++;
              if (j < n && (out[j] === 'e' || out[j] === 'E')) {
                let k = j + 1;
                if (k < n && (out[k] === '+' || out[k] === '-')) k++;
                if (k < n && /\d/.test(out[k])) {
                  j = k;
                  while (j < n && /\d/.test(out[j])) j++;
                }
              }
            }
            endPos = j;
          }
        }

        if (endPos > pos) {
          const operand = out.slice(pos, endPos);
          const sep = (cur.index > 0 && /[A-Za-z0-9_$]/.test(out[cur.index - 1])) ? ' ' : '';
          out = out.slice(0, cur.index) + sep + fnName + '(' + operand + ')' + out.slice(endPos);
          changed = true;
        }
      }
      if (!changed) break;
    }
    return out;
  }

  function splitTopLevelComma(str) {
    const parts = [];
    let paren = 0;
    let bracket = 0;
    let brace = 0;
    let start = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '(') paren++;
      else if (ch === ')') paren = Math.max(0, paren - 1);
      else if (ch === '[') bracket++;
      else if (ch === ']') bracket = Math.max(0, bracket - 1);
      else if (ch === '{') brace++;
      else if (ch === '}') brace = Math.max(0, brace - 1);
      else if (ch === ',' && paren === 0 && bracket === 0 && brace === 0) {
        parts.push(str.slice(start, i));
        start = i + 1;
      }
    }
    parts.push(str.slice(start));
    return parts;
  }

  function renameIdentInScope(text, origName, newName) {
    let out = '';
    const stack = [{ ternary: 0, inCaseExpr: false }];
    const n = text.length;
    let i = 0;

    while (i < n) {
      const ch = text[i];

      if (ch === '(' || ch === '[' || ch === '{') {
        stack.push({ ternary: 0, inCaseExpr: false });
        out += ch;
        i++;
        continue;
      }
      if (ch === ')' || ch === ']' || ch === '}') {
        if (stack.length > 1) stack.pop();
        out += ch;
        i++;
        continue;
      }
      if (ch === '?') {
        const prev = i > 0 ? text[i - 1] : '';
        const next = i + 1 < n ? text[i + 1] : '';
        if (prev !== '?' && next !== '?' && next !== '.') {
          stack[stack.length - 1].ternary++;
        }
        out += ch;
        i++;
        continue;
      }
      if (ch === ':') {
        const top = stack[stack.length - 1];
        if (top.ternary > 0) top.ternary--;
        else top.inCaseExpr = false;
        out += ch;
        i++;
        continue;
      }
      if (ch === ';') {
        const top = stack[stack.length - 1];
        top.ternary = 0;
        top.inCaseExpr = false;
        out += ch;
        i++;
        continue;
      }
      if (/\d/.test(ch)) {
        let j = i + 1;
        while (j < n && /[A-Za-z0-9_$]/.test(text[j])) j++;
        out += text.slice(i, j);
        i = j;
        continue;
      }
      if (/[A-Za-z_$]/.test(ch)) {
        let j = i + 1;
        while (j < n && /[A-Za-z0-9_$]/.test(text[j])) j++;
        const ident = text.slice(i, j);
        let prevIdx = i - 1;
        while (prevIdx >= 0 && /\s/.test(text[prevIdx])) prevIdx--;
        const afterDot = prevIdx >= 0 && text[prevIdx] === '.';
        let nextIdx = j;
        while (nextIdx < n && /\s/.test(text[nextIdx])) nextIdx++;
        const beforeColon = nextIdx < n && text[nextIdx] === ':';

        if (ident === 'case' && !afterDot && !beforeColon) {
          stack[stack.length - 1].inCaseExpr = true;
        }

        if (ident === origName) {
          let prevIdent = '';
          if (prevIdx >= 0 && /[A-Za-z0-9_$]/.test(text[prevIdx])) {
            let pStart = prevIdx;
            while (pStart >= 0 && /[A-Za-z0-9_$]/.test(text[pStart])) pStart--;
            prevIdent = text.slice(pStart + 1, prevIdx + 1);
          }
          const afterLabelRef = prevIdent === 'break' || prevIdent === 'continue';
          const top = stack[stack.length - 1];
          const inTernary = top.ternary > 0;
          const inCaseExpr = top.inCaseExpr;
          if (!afterDot && !afterLabelRef && (!beforeColon || inTernary || inCaseExpr)) {
            out += newName;
          } else {
            out += ident;
          }
        } else {
          out += ident;
        }
        i = j;
        continue;
      }

      out += ch;
      i++;
    }

    return out;
  }

  function transformStaticDecls(src) {
    let out = src;
    const hoisted = [];
    let counter = 0;
    let searchPos = 0;
    const staticHeadRe = /\bstatic\s+(const|let)\s+/g;

    while (searchPos < out.length) {
      staticHeadRe.lastIndex = searchPos;
      const m = staticHeadRe.exec(out);
      if (!m) break;

      const declStart = m.index + m[0].length;
      let parenDepth = 0;
      let bracketDepth = 0;
      let braceDepth = 0;
      let semiIdx = -1;
      for (let i = declStart; i < out.length; i++) {
        const ch = out[i];
        if (ch === '(') parenDepth++;
        else if (ch === ')') {
          if (parenDepth === 0) break;
          parenDepth--;
        } else if (ch === '[') bracketDepth++;
        else if (ch === ']') {
          if (bracketDepth === 0) break;
          bracketDepth--;
        } else if (ch === '{') braceDepth++;
        else if (ch === '}') {
          if (braceDepth === 0) break;
          braceDepth--;
        } else if (ch === ';' && parenDepth === 0 && bracketDepth === 0 && braceDepth === 0) {
          semiIdx = i;
          break;
        }
      }

      if (semiIdx < 0) {
        searchPos = declStart;
        continue;
      }

      const declText = out.slice(declStart, semiIdx);
      const afterDecl = semiIdx + 1;

      let depth = 0;
      let outerParen = 0;
      for (let i = 0; i < m.index; i++) {
        if (out[i] === '{') depth++;
        else if (out[i] === '}') depth = Math.max(0, depth - 1);
        else if (out[i] === '(') outerParen++;
        else if (out[i] === ')') outerParen = Math.max(0, outerParen - 1);
      }

      if (depth === 0 || outerParen > 0) {
        const repl = m[1] + ' ' + declText + ';';
        out = out.slice(0, m.index) + repl + out.slice(afterDecl);
        searchPos = m.index + repl.length;
        continue;
      }

      // Function-local / block-local static declaration: hoist storage & preserve C++ one-time init semantics
      let d = depth;
      let blockEnd = out.length;
      for (let i = afterDecl; i < out.length; i++) {
        if (out[i] === '{') d++;
        else if (out[i] === '}') {
          d--;
          if (d < depth) {
            blockEnd = i;
            break;
          }
        }
      }

      const declItems = splitTopLevelComma(declText);
      const parsed = [];
      let valid = true;
      for (let k = 0; k < declItems.length; k++) {
        const dm = /^\s*([A-Za-z_$]\w*)(?:\s*=\s*([\s\S]*))?$/.exec(declItems[k]);
        if (!dm) {
          valid = false;
          break;
        }
        const origName = dm[1];
        const initExpr = dm[2] !== undefined ? dm[2].trim() : '0';
        const sName = '__ard_static_' + origName + '_' + (counter++);
        parsed.push({ origName, sName, initExpr });
      }

      if (!valid || !parsed.length) {
        const repl = m[1] + ' ' + declText + ';';
        out = out.slice(0, m.index) + repl + out.slice(afterDecl);
        searchPos = m.index + repl.length;
        continue;
      }

      const initFlag = '__ard_static_init_' + (counter++);
      const hoistNames = parsed.map((p) => p.sName);
      hoisted.push('let ' + initFlag + ' = false, ' + hoistNames.join(', ') + ';');

      let restBody = out.slice(afterDecl, blockEnd);
      const assignStmts = [];
      for (let k = 0; k < parsed.length; k++) {
        let initExpr = parsed[k].initExpr;
        for (let r = 0; r < k; r++) {
          initExpr = renameIdentInScope(initExpr, parsed[r].origName, parsed[r].sName);
        }
        assignStmts.push(parsed[k].sName + ' = ' + initExpr + ';');
        restBody = renameIdentInScope(restBody, parsed[k].origName, parsed[k].sName);
      }

      const repl = 'if (!' + initFlag + ') { ' + initFlag + ' = true; ' + assignStmts.join(' ') + ' }';
      out = out.slice(0, m.index) + repl + restBody + out.slice(blockEnd);
      searchPos = m.index + repl.length;
    }

    if (hoisted.length) {
      out = hoisted.join('\n') + '\n' + out;
    }
    return out;
  }

  function maskLiteralsAndComments(src) {
    const tokens = [];
    let out = '';
    const n = src.length;
    let i = 0;

    while (i < n) {
      const ch = src[i];
      const next = i + 1 < n ? src[i + 1] : '';

      // Line comment
      if (ch === '/' && next === '/') {
        const start = i;
        i += 2;
        while (i < n && src[i] !== '\n') i++;
        const id = tokens.length;
        tokens.push({ type: 'comment', text: src.slice(start, i) });
        out += `__ARD_TOK_${id}__`;
        continue;
      }

      // Block comment
      if (ch === '/' && next === '*') {
        const start = i;
        i += 2;
        while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++;
        if (i < n) i += 2;
        const id = tokens.length;
        tokens.push({ type: 'comment', text: src.slice(start, i) });
        out += `__ARD_TOK_${id}__`;
        continue;
      }

      // Double or single quoted string/char literal
      if (ch === '"' || ch === '\'') {
        const quote = ch;
        const start = i;
        i += 1;
        while (i < n) {
          if (src[i] === '\\' && i + 1 < n) {
            i += 2;
            continue;
          }
          if (src[i] === quote) {
            i += 1;
            break;
          }
          if (src[i] === '\n') break;
          i += 1;
        }
        const id = tokens.length;
        tokens.push({ type: quote === '"' ? 'str' : 'char', text: src.slice(start, i) });
        out += `__ARD_TOK_${id}__`;
        continue;
      }

      out += ch;
      i += 1;
    }

    return { masked: out, tokens };
  }

  function stripCommentTokens(str, tokens) {
    return str.replace(/__ARD_TOK_(\d+)__/g, (full, idxStr) => {
      const tok = tokens[Number(idxStr)];
      return tok && tok.type === 'comment' ? '' : full;
    });
  }

  function skipWsIdx(str, idx) {
    let i = idx;
    while (i < str.length && /\s/.test(str[i])) i++;
    return i;
  }

  function skipWsAndCommentsIdx(str, idx, tokens) {
    let i = idx;
    while (i < str.length) {
      if (/\s/.test(str[i])) {
        i++;
        continue;
      }
      if (tokens && str[i] === '_' && str.startsWith('__ARD_TOK_', i)) {
        const m = /^__ARD_TOK_(\d+)__/.exec(str.slice(i));
        if (m) {
          const tok = tokens[Number(m[1])];
          if (tok && tok.type === 'comment') {
            i += m[0].length;
            continue;
          }
        }
      }
      break;
    }
    return i;
  }

  function matchKwAt(str, idx, kw) {
    if (!str.startsWith(kw, idx)) return false;
    if (idx > 0 && /[A-Za-z0-9_$.]/.test(str[idx - 1])) return false;
    const end = idx + kw.length;
    if (end < str.length && /[A-Za-z0-9_$]/.test(str[end])) return false;
    return true;
  }

  function findMatchingDelim(str, openIdx, openCh, closeCh) {
    if (openIdx < 0 || openIdx >= str.length || str[openIdx] !== openCh) return -1;
    let depth = 0;
    for (let i = openIdx; i < str.length; i++) {
      if (str[i] === openCh) depth++;
      else if (str[i] === closeCh) {
        depth--;
        if (depth === 0) return i + 1;
      }
    }
    return -1;
  }

  function findSingleStmtEnd(str, startIdx, tokens) {
    const n = str.length;
    const sIdx = skipWsAndCommentsIdx(str, startIdx, tokens);
    if (sIdx >= n) return n;
    if (str[sIdx] === '{') {
      const bEnd = findMatchingDelim(str, sIdx, '{', '}');
      return bEnd > 0 ? bEnd : n;
    }
    if (matchKwAt(str, sIdx, 'if') || matchKwAt(str, sIdx, 'for') || matchKwAt(str, sIdx, 'while') || matchKwAt(str, sIdx, 'switch')) {
      const kwLen = matchKwAt(str, sIdx, 'if') ? 2 : (matchKwAt(str, sIdx, 'for') ? 3 : (matchKwAt(str, sIdx, 'while') ? 5 : 6));
      const pIdx = skipWsAndCommentsIdx(str, sIdx + kwLen, tokens);
      const pEnd = str[pIdx] === '(' ? findMatchingDelim(str, pIdx, '(', ')') : -1;
      if (pEnd > 0) {
        let end = findSingleStmtEnd(str, pEnd, tokens);
        if (kwLen === 2) {
          const maybeElse = skipWsAndCommentsIdx(str, end, tokens);
          if (matchKwAt(str, maybeElse, 'else')) {
            end = findSingleStmtEnd(str, maybeElse + 4, tokens);
          }
        }
        return end;
      }
    }
    if (matchKwAt(str, sIdx, 'do')) {
      const bodyEnd = findSingleStmtEnd(str, sIdx + 2, tokens);
      const wIdx = skipWsAndCommentsIdx(str, bodyEnd, tokens);
      if (matchKwAt(str, wIdx, 'while')) {
        const wpIdx = skipWsAndCommentsIdx(str, wIdx + 5, tokens);
        const wpEnd = str[wpIdx] === '(' ? findMatchingDelim(str, wpIdx, '(', ')') : -1;
        if (wpEnd > 0) {
          const semi = skipWsAndCommentsIdx(str, wpEnd, tokens);
          return (semi < n && str[semi] === ';') ? semi + 1 : wpEnd;
        }
      }
      return bodyEnd;
    }
    let paren = 0, bracket = 0, brace = 0;
    for (let i = sIdx; i < n; i++) {
      const ch = str[i];
      if (ch === '(') paren++;
      else if (ch === ')') {
        if (paren === 0 && bracket === 0 && brace === 0) return i;
        paren = Math.max(0, paren - 1);
      } else if (ch === '[') bracket++;
      else if (ch === ']') bracket = Math.max(0, bracket - 1);
      else if (ch === '{') brace++;
      else if (ch === '}') {
        if (paren === 0 && bracket === 0 && brace === 0) return i;
        brace = Math.max(0, brace - 1);
      } else if (ch === ';' && paren === 0 && bracket === 0 && brace === 0) {
        return i + 1;
      }
    }
    return n;
  }

  function injectLoopYieldGuards(src, tokens) {
    const YIELD_STMT = 'if ((++__ardIter & 1023) === 0) await __yield();';
    let injected = false;

    function transform(seg, inAsync) {
      let out = '';
      let i = 0;
      const n = seg.length;
      while (i < n) {
        if (matchKwAt(seg, i, 'async')) {
          const fnIdx = skipWsAndCommentsIdx(seg, i + 5, tokens);
          if (matchKwAt(seg, fnIdx, 'function')) {
            const pOpen = seg.indexOf('(', fnIdx + 8);
            const pEnd = pOpen >= 0 ? findMatchingDelim(seg, pOpen, '(', ')') : -1;
            const bOpen = pEnd > 0 ? skipWsAndCommentsIdx(seg, pEnd, tokens) : -1;
            const bEnd = (bOpen >= 0 && seg[bOpen] === '{') ? findMatchingDelim(seg, bOpen, '{', '}') : -1;
            if (bEnd > bOpen) {
              out += seg.slice(i, bOpen + 1) + transform(seg.slice(bOpen + 1, bEnd - 1), true) + '}';
              i = bEnd;
              continue;
            }
          }
        }

        if (inAsync && (matchKwAt(seg, i, 'for') || matchKwAt(seg, i, 'while'))) {
          const kwLen = seg[i] === 'f' ? 3 : 5;
          const pOpen = skipWsAndCommentsIdx(seg, i + kwLen, tokens);
          const pEnd = (pOpen < n && seg[pOpen] === '(') ? findMatchingDelim(seg, pOpen, '(', ')') : -1;
          if (pEnd > 0) {
            const bIdx = skipWsAndCommentsIdx(seg, pEnd, tokens);
            if (bIdx < n && seg[bIdx] === '{') {
              const bEnd = findMatchingDelim(seg, bIdx, '{', '}');
              if (bEnd > bIdx) {
                injected = true;
                out += seg.slice(i, bIdx + 1) + ' ' + YIELD_STMT + ' ' + transform(seg.slice(bIdx + 1, bEnd - 1), true) + '}';
                i = bEnd;
                continue;
              }
            } else if (bIdx < n && seg[bIdx] === ';') {
              injected = true;
              out += seg.slice(i, pEnd) + seg.slice(pEnd, bIdx) + ' { ' + YIELD_STMT + ' }';
              i = bIdx + 1;
              continue;
            } else if (bIdx < n) {
              const stmtEnd = findSingleStmtEnd(seg, bIdx, tokens);
              if (stmtEnd > bIdx) {
                injected = true;
                out += seg.slice(i, bIdx) + '{ ' + YIELD_STMT + ' ' + transform(seg.slice(bIdx, stmtEnd), true) + ' }';
                i = stmtEnd;
                continue;
              }
            }
          }
        }

        if (inAsync && matchKwAt(seg, i, 'do')) {
          const bIdx = skipWsAndCommentsIdx(seg, i + 2, tokens);
          if (bIdx < n && seg[bIdx] !== ':') {
            if (seg[bIdx] === '{') {
              const bEnd = findMatchingDelim(seg, bIdx, '{', '}');
              if (bEnd > bIdx) {
                injected = true;
                out += seg.slice(i, bIdx + 1) + ' ' + YIELD_STMT + ' ' + transform(seg.slice(bIdx + 1, bEnd - 1), true) + '}';
                const wIdx = skipWsAndCommentsIdx(seg, bEnd, tokens);
                if (matchKwAt(seg, wIdx, 'while')) {
                  const wpOpen = skipWsAndCommentsIdx(seg, wIdx + 5, tokens);
                  const wpEnd = (wpOpen < n && seg[wpOpen] === '(') ? findMatchingDelim(seg, wpOpen, '(', ')') : -1;
                  if (wpEnd > 0) {
                    out += seg.slice(bEnd, wpEnd);
                    i = wpEnd;
                    continue;
                  }
                }
                i = bEnd;
                continue;
              }
            } else {
              const stmtEnd = findSingleStmtEnd(seg, bIdx, tokens);
              if (stmtEnd > bIdx) {
                injected = true;
                out += seg.slice(i, bIdx) + '{ ' + YIELD_STMT + ' ' + transform(seg.slice(bIdx, stmtEnd), true) + ' }';
                const wIdx = skipWsAndCommentsIdx(seg, stmtEnd, tokens);
                if (matchKwAt(seg, wIdx, 'while')) {
                  const wpOpen = skipWsAndCommentsIdx(seg, wIdx + 5, tokens);
                  const wpEnd = (wpOpen < n && seg[wpOpen] === '(') ? findMatchingDelim(seg, wpOpen, '(', ')') : -1;
                  if (wpEnd > 0) {
                    out += seg.slice(stmtEnd, wpEnd);
                    i = wpEnd;
                    continue;
                  }
                }
                i = stmtEnd;
                continue;
              }
            }
          }
        }

        out += seg[i];
        i++;
      }
      return out;
    }

    const code = transform(src, false);
    return { code, injected };
  }

  function expandFunctionMacros(src, fnMacros) {
    if (!fnMacros.length) return src;
    const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const byName = Object.create(null);
    fnMacros.forEach((m) => { byName[m.name] = m; });
    const namesPattern = fnMacros.map((m) => escRe(m.name)).join('|');
    const callRe = new RegExp('\\b(' + namesPattern + ')\\s*\\(', 'g');

    let out = src;
    for (let pass = 0; pass < 8; pass++) {
      let changed = false;
      let next = '';
      let pos = 0;
      callRe.lastIndex = 0;
      let m;
      while ((m = callRe.exec(out)) !== null) {
        if (m.index > 0 && out[m.index - 1] === '.') continue;
        const openIdx = m.index + m[0].length - 1;
        const closeIdx = findMatchingDelim(out, openIdx, '(', ')');
        if (closeIdx < 0) continue;
        const macro = byName[m[1]];
        const rawArgs = out.slice(openIdx + 1, closeIdx - 1);
        const args = (rawArgs.trim() === '' && macro.params.length === 0)
          ? []
          : splitTopLevelComma(rawArgs).map((a) => a.trim());
        let expanded = macro.body;
        if (macro.params.length > 0 && expanded) {
          const pRe = new RegExp('\\b(' + macro.params.map(escRe).join('|') + ')\\b', 'g');
          expanded = expanded.replace(pRe, (full, pName) => {
            const pIdx = macro.params.indexOf(pName);
            return (pIdx >= 0 && pIdx < args.length) ? args[pIdx] : full;
          });
        }
        next += out.slice(pos, m.index) + expanded;
        pos = closeIdx;
        callRe.lastIndex = closeIdx;
        changed = true;
      }
      if (!changed) break;
      out = next + out.slice(pos);
    }
    return out;
  }

  function initUninitScalarDecls(src) {
    const letCaptureRe = new RegExp(
      '\\b(?:unsigned\\s+|signed\\s+)?(void|int|long\\s+long|long|short|float|double|bool|boolean|byte|word|char|String|uint8_t|uint16_t|uint32_t|uint64_t|int8_t|int16_t|int32_t|int64_t|size_t)(?:\\s*(?:\\*+|&)\\s*|\\s+)(?=[A-Za-z_])',
      'g'
    );
    let out = src;
    let searchPos = 0;
    while (searchPos < out.length) {
      letCaptureRe.lastIndex = searchPos;
      const m = letCaptureRe.exec(out);
      if (!m) break;
      if (m.index > 0 && out[m.index - 1] === '.') {
        searchPos = m.index + m[0].length;
        continue;
      }
      const baseType = m[1];
      const defaultVal = baseType === 'String' ? '""' : ((baseType === 'bool' || baseType === 'boolean') ? 'false' : '0');
      const declStart = m.index + m[0].length;
      let paren = 0, bracket = 0, brace = 0;
      let semiIdx = -1;
      for (let i = declStart; i < out.length; i++) {
        const ch = out[i];
        if (ch === '(') paren++;
        else if (ch === ')') {
          if (paren === 0) break;
          paren--;
        } else if (ch === '[') bracket++;
        else if (ch === ']') {
          if (bracket === 0) break;
          bracket--;
        } else if (ch === '{') brace++;
        else if (ch === '}') {
          if (brace === 0) break;
          brace--;
        } else if (ch === ';' && paren === 0 && bracket === 0 && brace === 0) {
          semiIdx = i;
          break;
        }
      }
      if (semiIdx < 0) {
        const repl = 'let ';
        out = out.slice(0, m.index) + repl + out.slice(declStart);
        searchPos = m.index + repl.length;
        continue;
      }
      const declText = out.slice(declStart, semiIdx);
      const items = splitTopLevelComma(declText);
      const updated = items.map((item) => {
        if (/^\s*([A-Za-z_$]\w*)\s*$/.test(item)) {
          return item + ' = ' + defaultVal;
        }
        return item;
      }).join(',');
      const repl = 'let ' + updated + ';';
      out = out.slice(0, m.index) + repl + out.slice(semiIdx + 1);
      searchPos = m.index + repl.length;
    }
    return out;
  }

  function transpileSketch(code) {
    let s = String(code || '').replace(/\r\n?/g, '\n');
    // Join backslash line continuations
    s = s.replace(/\\\n/g, ' ');

    const { masked, tokens } = maskLiteralsAndComments(s);
    s = masked;

    // Preprocessor directives (function-like #define first, then object-like #define)
    s = s.replace(/^[ \t]*#\s*include\s+(?:<[^>]+>|__ARD_TOK_\d+__)/gm, '// $&');
    const fnMacros = [];
    s = s.replace(/^[ \t]*#\s*define\s+([A-Za-z_]\w*)\(([^)]*)\)[ \t]*([^\n]*)$/gm, (_, name, rawArgs, val) => {
      const params = rawArgs.split(',').map((p) => p.trim()).filter(Boolean);
      const body = val ? stripCommentTokens(val, tokens).trim() : '';
      fnMacros.push({ name, params, body });
      return `// #define ${name}(${rawArgs})`;
    });
    s = s.replace(/^[ \t]*#\s*define\s+([A-Za-z_]\w*)(?:[ \t]+([^\n]*))?$/gm, (_, name, val) => {
      const cleaned = val ? stripCommentTokens(val, tokens).trim() : '';
      return cleaned ? `const ${name} = ${cleaned};` : `const ${name} = true;`;
    });
    s = expandFunctionMacros(s, fnMacros);

    // Arduino library object constructors
    s = s.replace(/\bServo\s+([A-Za-z_]\w*)\s*;/g, 'const $1 = __createServo();');
    s = s.replace(/\bLiquidCrystal\s+([A-Za-z_]\w*)\s*\([^)]*\)\s*;/g, 'const $1 = __createLCD();');
    s = s.replace(/\bAdafruit_SSD1306\s+([A-Za-z_]\w*)(?:\s*\([^)]*\))?\s*;/g, 'const $1 = __createOLED();');

    // Strip C/C++ forward function prototypes (e.g. void blinkLed(int ms);)
    s = s.replace(CPP_PROTO_RE, (full, name, args) => {
      const trimmedArgs = String(args || '').trim();
      const isVoidRet = /^\s*(?:static\s+|inline\s+)?(?:const\s+)?void(?:\s*\*+)?\b/.test(full);
      const isEmptyOrVoidArgs = trimmedArgs === '' || trimmedArgs === 'void';
      const hasTypedArgs = CPP_PROTO_ARG_TYPE_RE.test(trimmedArgs);
      if (isVoidRet || isEmptyOrVoidArgs || hasTypedArgs) {
        return `/* prototype ${name} */`;
      }
      return full;
    });

    // setup() and loop()
    s = s.replace(/\bvoid\s+setup\s*\(\s*(?:void)?\s*\)/g, 'async function setup()');
    s = s.replace(/\bvoid\s+loop\s*\(\s*(?:void)?\s*\)/g, 'async function loop()');

    const areAllComments = (tokSeq) => {
      if (!tokSeq) return true;
      const matches = tokSeq.match(/__ARD_TOK_(\d+)__/g) || [];
      for (let i = 0; i < matches.length; i++) {
        const idx = Number(matches[i].slice(10, -2));
        if (!tokens[idx] || tokens[idx].type !== 'comment') return false;
      }
      return true;
    };

    // User helper functions -> async function + track names
    const userAsyncFns = new Set();
    s = s.replace(CPP_FN_RE, (full, name, args, between) => {
      if (!areAllComments(between)) return full;
      const cleanArgs = args
        .split(',')
        .map((a) => {
          const t = a.trim().replace(/\[\s*\]\s*$/, '').replace(CPP_ARG_STRIP_RE, '');
          return t.replace(/\[\s*\]\s*$/, '').trim();
        })
        .filter((a) => a && a !== 'void')
        .join(', ');
      if (name !== 'setup' && name !== 'loop') {
        userAsyncFns.add(name);
      }
      return `async function ${name}(${cleanArgs})${between || ' '}{`;
    });

    // Normalize `const static` -> `static const` and strip C++ float (f/F) and integer (UL/L/u/LL) literal suffixes BEFORE casts
    s = s.replace(/\bconst\s+static\b/g, 'static const');
    s = s.replace(/(^|[^A-Za-z0-9_.])((?:(?:\d+\.\d*|\.\d+)(?:[eE][+-]?\d+)?|\d+[eE][+-]?\d+))[fF]\b/g, '$1$2');
    s = s.replace(/(^|[^A-Za-z0-9_.$])(0[xX][0-9A-Fa-f]+|0[bB][01]+)(?:[uU](?:ll|LL|[lL])?|(?:ll|LL|[lL])[uU]?)\b/g, '$1$2');
    s = s.replace(/(^|[^A-Za-z0-9_.$])(\d+)(?:[uU](?:ll|LL|[lL])?|(?:ll|LL|[lL])[uU]?)\b/g, '$1$2');

    // C-style array initializers
    s = s.replace(CPP_CHAR_STR_ARR_RE, (full, isConst, name, tokSeq) => {
      const matches = tokSeq.match(/__ARD_TOK_(\d+)__/g) || [];
      let strCount = 0;
      for (let i = 0; i < matches.length; i++) {
        const idx = Number(matches[i].slice(10, -2));
        const tok = tokens[idx];
        if (!tok) return full;
        if (tok.type === 'str') strCount++;
        else if (tok.type !== 'comment') return full;
      }
      if (strCount !== 1) return full;
      return (isConst ? 'const ' : 'let ') + name + ' = ' + tokSeq;
    });
    s = s.replace(CPP_CONST_ARR_RE, (full, name, commentSeq, items) => {
      if (!areAllComments(commentSeq)) return full;
      return 'const ' + name + ' = ' + (commentSeq || '') + '[' + items + ']';
    });
    s = s.replace(CPP_VAR_ARR_RE, (full, name, commentSeq, items) => {
      if (!areAllComments(commentSeq)) return full;
      return 'let ' + name + ' = ' + (commentSeq || '') + '[' + items + ']';
    });
    s = s.replace(CPP_UNINIT_ARR_RE, 'let $1 = new Array($2).fill(0);');

    // C-style primitive casts (balanced parenthesis aware, right-to-left for chained casts)
    s = replaceCppCasts(s);

    // Variable declarations (default-initialize uninitialized scalars so += doesn't produce NaN/undefined)
    s = s.replace(CPP_CONST_VAR_RE, 'const ');
    s = initUninitScalarDecls(s);

    // Arduino C++ functional casts: int(x), float(x), byte(x), word(x), boolean(x), etc.
    s = s.replace(/(^|[^.\w$])(int|float|double|long|short|byte|word|boolean)(?=\s*\()/g, '$1__ardCast.$2');

    // Support static global & function-local static variables
    s = transformStaticDecls(s);

    // Timing helpers
    s = s.replace(/\bdelay\s*\(/g, 'await __delay(');
    s = s.replace(/\bdelayMicroseconds\s*\(/g, 'await __delayMicro(');

    // Await calls to user-defined async helper functions
    if (userAsyncFns.size > 0) {
      const fnList = Array.from(userAsyncFns).join('|');
      const callRe = new RegExp(`(^|[^.\\w$])(${fnList})\\s*\\(`, 'g');
      s = s.replace(callRe, (full, pre, fnName, offset, whole) => {
        const before = whole.slice(Math.max(0, offset - 24), offset) + pre;
        if (/(?:function|await)\s+$/.test(before)) return full;
        return `${pre}await ${fnName}(`;
      });
    }

    // Inject non-blocking async yield guards into while/for/do-while loops
    const guarded = injectLoopYieldGuards(s, tokens);
    s = guarded.code;
    if (guarded.injected) {
      s = 'let __ardIter = 0;\n' + s;
    }

    // Restore masked string literals and comments
    s = s.replace(/__ARD_TOK_(\d+)__/g, (_, idxStr) => {
      const tok = tokens[Number(idxStr)];
      return tok ? tok.text : '';
    });

    return s;
  }

  function compileSketch(code) {
    const diagnostics = [];
    const src = String(code || '');
    const { masked } = maskLiteralsAndComments(src);

    // Bracket balance check on masked code
    const stack = [];
    const pairs = { '{': '}', '(': ')', '[': ']' };
    const closing = { '}': '{', ')': '(', ']': '[' };
    let lineNum = 1;
    for (let i = 0; i < masked.length; i++) {
      const ch = masked[i];
      if (ch === '\n') lineNum++;
      if (pairs[ch]) {
        stack.push({ ch, line: lineNum });
      } else if (closing[ch]) {
        if (!stack.length || stack[stack.length - 1].ch !== closing[ch]) {
          diagnostics.push({ level: 'error', line: lineNum, message: `Unmatched '${ch}'` });
          break;
        }
        stack.pop();
      }
    }
    if (stack.length && diagnostics.length === 0) {
      const unclosed = stack[stack.length - 1];
      diagnostics.push({ level: 'error', line: unclosed.line, message: `Unclosed '${unclosed.ch}'` });
    }

    const jsCode = transpileSketch(src);
    try {
      new Function(
        'HIGH', 'LOW', 'INPUT', 'OUTPUT', 'INPUT_PULLUP', 'LED_BUILTIN',
        'A0', 'A1', 'A2', 'A3', 'A4', 'A5',
        'DEC', 'HEX', 'OCT', 'BIN',
        '__delay', '__delayMicro', '__yield', 'millis', 'pinMode', 'digitalWrite', 'digitalRead',
        'analogWrite', 'analogRead', 'map', 'constrain', 'abs', 'min', 'max', 'round', 'sin', 'cos',
        'pulseIn', 'readUltrasonicCm', 'readTempC', 'readHumidity', 'readLightPct',
        'readGasPpm', 'readPitchDeg', 'readRollDeg', 'readMotorDir', 'readPIR',
        'tone', 'noTone', 'Serial', 'F', '__ardCast', '__createServo', '__createLCD', '__createOLED',
        jsCode + '\nreturn { setup: typeof setup === "function" ? setup : null, loop: typeof loop === "function" ? loop : null };'
      );
    } catch (err) {
      diagnostics.push({
        level: 'error',
        line: 1,
        message: err ? String(err.message || err) : 'Syntax error'
      });
    }

    if (!/\basync\s+function\s+setup\s*\(/.test(jsCode)) {
      diagnostics.push({ level: 'warning', line: 1, message: 'No setup() function found' });
    }
    if (!/\basync\s+function\s+loop\s*\(/.test(jsCode)) {
      diagnostics.push({ level: 'warning', line: 1, message: 'No loop() function found' });
    }

    return { code: jsCode, diagnostics };
  }

  /* ---------- Serial Plotter Frame Parser ---------- */
  function parseSerialPlotLine(line, tMs) {
    const trimmed = String(line || '').trim();
    if (!trimmed || /^\[Serial\s*@/i.test(trimmed)) return null;

    // 1. Key=Value or Key:Value pairs (e.g., "A0=560 PWM=140", "T=29.0C RH=54% Gas=160ppm")
    const kvRe = /([A-Za-z_][A-Za-z0-9_-]*)\s*[:=]\s*(-?\d+(?:\.\d+)?)/g;
    const labels = [];
    const values = [];
    let match;
    while ((match = kvRe.exec(trimmed)) !== null) {
      labels.push(match[1]);
      values.push(Number(match[2]));
    }
    if (values.length > 0) {
      return { tMs, values, labels };
    }

    // 2. Pure numeric CSV / TSV / space-separated frames (e.g. "2.5, 4.1" or "100 200 300")
    if (/^-?\d+(?:\.\d+)?(?:\s*[,\t ]\s*-?\d+(?:\.\d+)?)*$/.test(trimmed)) {
      const parts = trimmed.split(/\s*[,\t ]\s*/).filter(Boolean);
      parts.forEach((p, idx) => {
        labels.push('CH' + (idx + 1));
        values.push(Number(p));
      });
      if (values.length > 0) {
        return { tMs, values, labels };
      }
    }

    return null;
  }

  const SERIAL_FMT = {
    DEC: { __serialFmt: 'DEC', base: 10, valueOf() { return 10; }, toString() { return '10'; } },
    HEX: { __serialFmt: 'HEX', base: 16, valueOf() { return 16; }, toString() { return '16'; } },
    OCT: { __serialFmt: 'OCT', base: 8, valueOf() { return 8; }, toString() { return '8'; } },
    BIN: { __serialFmt: 'BIN', base: 2, valueOf() { return 2; }, toString() { return '2'; } }
  };

  function formatSerialValue(val, fmt) {
    if (val === undefined || val === null) return '';
    if (fmt === undefined || fmt === null) return String(val);
    const num = Number(val);
    if (isNaN(num)) return String(val);
    if (fmt && typeof fmt === 'object' && fmt.__serialFmt) {
      if (fmt.__serialFmt === 'HEX') return (Math.trunc(num) >>> 0).toString(16).toUpperCase();
      if (fmt.__serialFmt === 'BIN') return (Math.trunc(num) >>> 0).toString(2);
      if (fmt.__serialFmt === 'OCT') return (Math.trunc(num) >>> 0).toString(8);
      if (fmt.__serialFmt === 'DEC') return String(Math.trunc(num));
    }
    if (typeof val === 'number' && typeof fmt === 'number' && isFinite(fmt) && fmt >= 0) {
      return num.toFixed(Math.min(20, Math.trunc(fmt)));
    }
    return String(val);
  }

  /* ---------- Runner Factory ---------- */
  function createRunner(onLog, onUpdate, circuitBridge) {
    const state = createBoardState();
    let runToken = 0;
    let audioCtx = null;
    let oscNode = null;
    let gainNode = null;
    let soundEnabled = false;

    let boundCircuit = (circuitBridge && circuitBridge.circuit) ? circuitBridge.circuit : null;
    let loadedCode = '';
    let activeRun = null;
    let pauseStartedMs = 0;
    let totalPausedMs = 0;
    let virtualTimeOffsetMs = 0;
    let activeLoopPromise = null;

    function updateAudio(freq) {
      if (!soundEnabled || !state.running || state.paused || freq <= 20) {
        if (gainNode && audioCtx) {
          try { gainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.015); } catch (_) {}
        }
        return;
      }
      try {
        if (!audioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          audioCtx = new AC();
          oscNode = audioCtx.createOscillator();
          gainNode = audioCtx.createGain();
          oscNode.type = 'square';
          gainNode.gain.value = 0;
          oscNode.connect(gainNode);
          gainNode.connect(audioCtx.destination);
          oscNode.start();
        }
        if (audioCtx.state === 'suspended') audioCtx.resume();
        oscNode.frequency.setTargetAtTime(Math.min(4000, Math.max(80, freq)), audioCtx.currentTime, 0.01);
        gainNode.gain.setTargetAtTime(0.032, audioCtx.currentTime, 0.015);
      } catch (_) {}
    }

    function abortRun(runCtrl) {
      if (!runCtrl) return;
      runCtrl.aborted = true;
      runCtrl.stepBudget = 0;
      runCtrl.activeTimers.forEach((entry) => {
        entry.onStepWake = null;
        if (entry.id !== null && typeof clearTimeout === 'function') clearTimeout(entry.id);
        if (entry.reject) {
          try { entry.reject(new Error('__SIM_STOPPED__')); } catch (_) {}
        }
      });
      runCtrl.activeTimers.clear();
      const waiters = runCtrl.pauseWaiters.slice();
      runCtrl.pauseWaiters = [];
      waiters.forEach((w) => {
        try { w.reject(new Error('__SIM_STOPPED__')); } catch (_) {}
      });
      const stepWaiters = runCtrl.stepWaiters.slice();
      runCtrl.stepWaiters = [];
      stepWaiters.forEach((fn) => {
        try { fn(); } catch (_) {}
      });
    }

    function flushPauseWaiters(runCtrl, reason) {
      if (!runCtrl) return;
      const list = runCtrl.pauseWaiters.slice();
      runCtrl.pauseWaiters = [];
      list.forEach((w) => {
        try { w.resolve(reason); } catch (_) {}
      });
    }

    function wakeStepTimers(runCtrl) {
      if (!runCtrl) return;
      const list = Array.from(runCtrl.activeTimers);
      list.forEach((entry) => {
        if (typeof entry.onStepWake === 'function') {
          try { entry.onStepWake(); } catch (_) {}
        }
      });
    }

    function resolveOneStepWaiter(runCtrl) {
      if (!runCtrl || !runCtrl.stepWaiters.length) return;
      if (runCtrl.stepBudget > 0 && runCtrl.stepWaiters.length > 1) {
        const fn = runCtrl.stepWaiters.shift();
        try { fn(); } catch (_) {}
      } else {
        const list = runCtrl.stepWaiters.slice();
        runCtrl.stepWaiters = [];
        list.forEach((fn) => {
          try { fn(); } catch (_) {}
        });
      }
    }

    function flushStepWaiters(runCtrl) {
      if (!runCtrl) return;
      const list = runCtrl.stepWaiters.slice();
      runCtrl.stepWaiters = [];
      list.forEach((fn) => {
        try { fn(); } catch (_) {}
      });
    }

    function syncCircuitImmediate() {
      if (boundCircuit && typeof window !== 'undefined' && window.ArduinoCircuit && typeof window.ArduinoCircuit.stepPhysics === 'function') {
        window.ArduinoCircuit.stepPhysics(boundCircuit, state, state.env, 0);
      }
      if (circuitBridge && typeof circuitBridge.onPinChange === 'function') {
        try { circuitBridge.onPinChange(state, boundCircuit); } catch (_) {}
      }
    }

    function stop() {
      runToken++;
      state.running = false;
      state.paused = false;
      state.buzzerFreq = 0;
      const prevRun = activeRun;
      activeRun = null;
      abortRun(prevRun);
      updateAudio(0);
      if (onUpdate) onUpdate(state);
    }

    function resetBoard() {
      stop();
      const envKeep = Object.assign({}, state.env);
      const scopeKeep = { pinA: state.scope.pinA, pinB: state.scope.pinB };
      const fresh = createBoardState();
      Object.assign(state, fresh);
      state.env = envKeep;
      state.scope.pinA = scopeKeep.pinA;
      state.scope.pinB = scopeKeep.pinB;
      pauseStartedMs = 0;
      totalPausedMs = 0;
      virtualTimeOffsetMs = 0;
      syncCircuitImmediate();
    }

    function bindCircuit(circuit) {
      boundCircuit = circuit || null;
    }

    function sampleScope() {
      const getPinV = (pin) => {
        if (pin < 0 || pin >= 20) return 0;
        if (state.pwmOut[pin] >= 0) {
          const duty = state.pwmOut[pin] / 255;
          const phase = ((performance.now() * 0.012) % 1);
          return phase < duty ? 5.0 : 0.0;
        }
        return state.digitalOut[pin] ? 5.0 : 0.0;
      };
      state.scope.samplesA.push(getPinV(state.scope.pinA));
      if (state.scope.samplesA.length > 120) state.scope.samplesA.shift();
      state.scope.samplesB.push(getPinV(state.scope.pinB));
      if (state.scope.samplesB.length > 120) state.scope.samplesB.shift();
      const a0v = (state.circuitAnalogIn && state.circuitAnalogIn[0] !== null && state.circuitAnalogIn[0] !== undefined)
        ? (state.circuitAnalogIn[0] / 1023) * 5.0
        : (state.env.potVal / 1023) * 5.0;
      state.scope.analogTrace.push(a0v);
      if (state.scope.analogTrace.length > 120) state.scope.analogTrace.shift();
    }

    function sendSerialInput(text) {
      const str = String(text === undefined || text === null ? '' : text);
      for (let i = 0; i < str.length; i++) {
        state.serialRxBuffer.push(str.charCodeAt(i) & 0xff);
        if (state.serialRxBuffer.length > 1024) state.serialRxBuffer.shift();
      }
    }

    async function runSketchInternal(code, onSerial, onError, startPaused, initialStepBudget, initialStepWaiter, initialRxBuffer) {
      resetBoard();
      loadedCode = String(code || '');
      const myToken = ++runToken;
      const runCtrl = {
        token: myToken,
        aborted: false,
        stepBudget: initialStepBudget || 0,
        inSingleStep: false,
        activeTimers: new Set(),
        pauseWaiters: [],
        stepWaiters: typeof initialStepWaiter === 'function' ? [initialStepWaiter] : []
      };
      activeRun = runCtrl;

      state.running = true;
      state.paused = Boolean(startPaused);
      state.stepCount = 0;
      state.startMs = performance.now();
      state.lastError = null;
      if (Array.isArray(initialRxBuffer) && initialRxBuffer.length) {
        state.serialRxBuffer = initialRxBuffer;
      }
      pauseStartedMs = state.paused ? state.startMs : 0;
      totalPausedMs = 0;
      virtualTimeOffsetMs = 0;

      const HIGH = 1;
      const LOW = 0;
      const INPUT = 'INPUT';
      const OUTPUT = 'OUTPUT';
      const INPUT_PULLUP = 'INPUT_PULLUP';
      const LED_BUILTIN = 13;
      const A0 = 14, A1 = 15, A2 = 16, A3 = 17, A4 = 18, A5 = 19;
      const DEC = SERIAL_FMT.DEC, HEX = SERIAL_FMT.HEX, OCT = SERIAL_FMT.OCT, BIN = SERIAL_FMT.BIN;
      const F = (s) => s;
      const __ardCast = {
        int: (v) => Math.trunc(Number(v) || 0),
        long: (v) => Math.trunc(Number(v) || 0),
        short: (v) => Math.trunc(Number(v) || 0),
        float: (v) => Number(v) || 0,
        double: (v) => Number(v) || 0,
        byte: (v) => (Math.trunc(Number(v) || 0) & 0xff),
        char: (v) => (typeof v === 'string' ? (v.length ? v[0] : '\0') : String.fromCharCode(Math.trunc(Number(v) || 0) & 0xff)),
        word: (v, lo) => (lo !== undefined
          ? (((Math.trunc(Number(v) || 0) & 0xff) << 8) | (Math.trunc(Number(lo) || 0) & 0xff))
          : (Math.trunc(Number(v) || 0) & 0xffff)),
        boolean: (v) => Boolean(v)
      };

      const checkAbort = () => {
        if (runCtrl.aborted || myToken !== runToken || !state.running) throw new Error('__SIM_STOPPED__');
      };

      const waitPauseGate = () => new Promise((resolve, reject) => {
        if (runCtrl.aborted || myToken !== runToken || !state.running) {
          reject(new Error('__SIM_STOPPED__'));
          return;
        }
        runCtrl.pauseWaiters.push({ resolve, reject });
      });

      const __yield = () => new Promise((resolve, reject) => {
        if (runCtrl.aborted || myToken !== runToken || !state.running) {
          reject(new Error('__SIM_STOPPED__'));
          return;
        }
        if (state.paused && runCtrl.stepBudget > 0) {
          state.stepCount += 1;
          runCtrl.stepBudget = Math.max(0, runCtrl.stepBudget - 1);
          if (onUpdate) onUpdate(state);
          resolveOneStepWaiter(runCtrl);
          if (runCtrl.stepBudget <= 0) {
            runCtrl.inSingleStep = false;
          }
        }
        if (state.paused && runCtrl.stepBudget <= 0) {
          runCtrl.inSingleStep = false;
          waitPauseGate().then(() => {
            if (runCtrl.aborted || myToken !== runToken || !state.running) reject(new Error('__SIM_STOPPED__'));
            else {
              if (state.paused && runCtrl.stepBudget > 0) runCtrl.inSingleStep = true;
              resolve();
            }
          }, () => reject(new Error('__SIM_STOPPED__')));
          return;
        }
        const entry = { id: null, reject, onStepWake: null };
        entry.onStepWake = () => {
          entry.onStepWake = null;
          if (entry.id !== null) {
            if (typeof clearTimeout === 'function') clearTimeout(entry.id);
            entry.id = null;
          }
          runCtrl.activeTimers.delete(entry);
          if (runCtrl.aborted || myToken !== runToken || !state.running) reject(new Error('__SIM_STOPPED__'));
          else resolve();
        };
        entry.id = setTimeout(() => {
          entry.id = null;
          entry.onStepWake = null;
          runCtrl.activeTimers.delete(entry);
          if (runCtrl.aborted || myToken !== runToken || !state.running) {
            reject(new Error('__SIM_STOPPED__'));
          } else if (state.paused && runCtrl.stepBudget <= 0) {
            runCtrl.inSingleStep = false;
            waitPauseGate().then(() => {
              if (runCtrl.aborted || myToken !== runToken || !state.running) reject(new Error('__SIM_STOPPED__'));
              else {
                if (state.paused && runCtrl.stepBudget > 0) runCtrl.inSingleStep = true;
                resolve();
              }
            }, () => reject(new Error('__SIM_STOPPED__')));
          } else {
            resolve();
          }
        }, 0);
        runCtrl.activeTimers.add(entry);
      });

      const __delay = (ms) => new Promise((resolve, reject) => {
        if (runCtrl.aborted || myToken !== runToken || !state.running) {
          reject(new Error('__SIM_STOPPED__'));
          return;
        }
        const rawMs = Math.max(0, Number(ms) || 0);
        if (runCtrl.inSingleStep || runCtrl.stepBudget > 0) {
          virtualTimeOffsetMs += rawMs;
          const entry = { id: null, reject, onStepWake: null };
          entry.id = setTimeout(() => {
            entry.id = null;
            runCtrl.activeTimers.delete(entry);
            if (runCtrl.aborted || myToken !== runToken || !state.running) reject(new Error('__SIM_STOPPED__'));
            else resolve();
          }, 0);
          runCtrl.activeTimers.add(entry);
          return;
        }
        const wait = Math.max(8, Math.min(4000, rawMs || 10));
        const entry = { id: null, reject, onStepWake: null };
        const arm = (remaining) => {
          if (runCtrl.aborted || myToken !== runToken || !state.running) {
            entry.onStepWake = null;
            runCtrl.activeTimers.delete(entry);
            reject(new Error('__SIM_STOPPED__'));
            return;
          }
          if (runCtrl.inSingleStep || runCtrl.stepBudget > 0) {
            virtualTimeOffsetMs += remaining;
            entry.onStepWake = null;
            entry.id = setTimeout(() => {
              entry.id = null;
              runCtrl.activeTimers.delete(entry);
              if (runCtrl.aborted || myToken !== runToken || !state.running) reject(new Error('__SIM_STOPPED__'));
              else resolve();
            }, 0);
            runCtrl.activeTimers.add(entry);
            return;
          }
          if (state.paused) {
            waitPauseGate().then(() => {
              arm(remaining);
            }, () => {
              entry.onStepWake = null;
              runCtrl.activeTimers.delete(entry);
              reject(new Error('__SIM_STOPPED__'));
            });
            return;
          }
          const sliceStart = performance.now();
          entry.onStepWake = () => {
            entry.onStepWake = null;
            if (entry.id !== null) {
              if (typeof clearTimeout === 'function') clearTimeout(entry.id);
              entry.id = null;
            }
            runCtrl.activeTimers.delete(entry);
            const elapsed = Math.max(0, performance.now() - sliceStart);
            arm(Math.max(0, remaining - elapsed));
          };
          entry.id = setTimeout(() => {
            entry.id = null;
            entry.onStepWake = null;
            runCtrl.activeTimers.delete(entry);
            if (runCtrl.aborted || myToken !== runToken || !state.running) {
              reject(new Error('__SIM_STOPPED__'));
              return;
            }
            if (runCtrl.inSingleStep || runCtrl.stepBudget > 0) {
              const elapsed = Math.max(0, performance.now() - sliceStart);
              virtualTimeOffsetMs += Math.max(0, remaining - elapsed);
              resolve();
              return;
            }
            if (state.paused) {
              const elapsed = Math.max(0, performance.now() - sliceStart);
              arm(Math.max(0, remaining - elapsed));
              return;
            }
            resolve();
          }, remaining);
          runCtrl.activeTimers.add(entry);
        };
        arm(wait);
      });

      const __delayMicro = (us) => {
        if (runCtrl.inSingleStep || runCtrl.stepBudget > 0) {
          virtualTimeOffsetMs += (Number(us) || 0) / 1000;
          return __delay(0);
        }
        return __delay(8);
      };

      const millis = () => {
        const now = state.paused ? pauseStartedMs : performance.now();
        return Math.max(0, Math.round(now - state.startMs - totalPausedMs + virtualTimeOffsetMs));
      };

      const pinMode = (pin, mode) => {
        const p = Number(pin);
        if (p >= 0 && p < 20) {
          state.pinMode[p] = mode;
          syncCircuitImmediate();
          if (onUpdate) onUpdate(state);
        }
      };

      const digitalWrite = (pin, val) => {
        const p = Number(pin);
        if (p < 0 || p >= 20) return;
        const prev = state.digitalOut[p];
        const next = val ? 1 : 0;
        state.pwmOut[p] = -1;
        state.digitalOut[p] = next;

        // Track A4988 STEP rising edge on Pin 3 (DIR on Pin 2)
        if (p === 2) state.stepperDir = next ? 1 : -1;
        if (p === 3 && prev === 0 && next === 1) {
          state.stepperSteps += state.stepperDir;
        }
        // Track ULN2003 4-phase coils on Pins 8, 9, 10, 11
        if (p >= 8 && p <= 11) {
          state.ulnCoils[p - 8] = next;
          if (next === 1) state.ulnAngle = (state.ulnAngle + (state.env.motorDir >= 0 ? 15 : -15) + 360) % 360;
        }
        // Track 5V Relay on Pin 7
        if (p === 7) state.relayOn = next === 1;

        syncCircuitImmediate();
        if (onUpdate) onUpdate(state);
      };

      const digitalRead = (pin) => {
        const p = Number(pin);
        if (p < 0 || p >= 20) return 0;
        if (state.pinMode[p] === OUTPUT) {
          return state.digitalOut[p] ? 1 : 0;
        }
        if (state.circuitDigitalIn && state.circuitDigitalIn[p] !== null && state.circuitDigitalIn[p] !== undefined) {
          return state.circuitDigitalIn[p] ? 1 : 0;
        }
        if (p === 2) {
          if (state.pinMode[p] === INPUT_PULLUP) return state.env.buttonPressed ? 0 : 1;
          return state.env.buttonPressed ? 1 : 0;
        }
        if (p === 4) return state.env.pirMotion ? 1 : 0;
        if (p === 5) return state.env.motorDir >= 0 ? 1 : 0;
        return state.digitalIn[p] || 0;
      };

      const analogWrite = (pin, val) => {
        const p = Number(pin);
        if (p >= 0 && p < 20) {
          const clamped = Math.max(0, Math.min(255, Math.round(Number(val) || 0)));
          state.digitalOut[p] = clamped >= 128 ? 1 : 0;
          state.pwmOut[p] = PWM_PINS.has(p) ? clamped : -1;
          syncCircuitImmediate();
          if (onUpdate) onUpdate(state);
        }
      };

      const analogRead = (pin) => {
        const p = Number(pin);
        const idx = p >= 14 ? p - 14 : p;
        if (idx < 0 || idx >= 6) return 0;
        if (state.circuitAnalogIn && state.circuitAnalogIn[idx] !== null && state.circuitAnalogIn[idx] !== undefined) {
          return Math.max(0, Math.min(1023, Math.round(state.circuitAnalogIn[idx])));
        }
        if (idx === 0) return Math.round(state.env.potVal);
        if (idx === 1) return Math.round((state.env.lightPct / 100) * 1023);
        if (idx === 2) {
          const v = 0.5 + 0.01 * state.env.tempC;
          return Math.max(0, Math.min(1023, Math.round((v / 5.0) * 1023)));
        }
        if (idx === 3) return Math.round(((state.env.gasPpm - 50) / 850) * 1023);
        return state.analogIn[idx] || 0;
      };

      const map = (x, inMin, inMax, outMin, outMax) => (
        inMax === inMin ? outMin : Math.round(((x - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin)
      );
      const constrain = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
      const abs = Math.abs;
      const min = Math.min;
      const max = Math.max;
      const round = Math.round;
      const sin = Math.sin;
      const cos = Math.cos;

      const pulseIn = () => Math.round((state.env.distanceCm * 2) / 0.0343);
      const readUltrasonicCm = () => Number(state.env.distanceCm.toFixed(1));
      const readTempC = () => Number(state.env.tempC.toFixed(1));
      const readHumidity = () => Math.round(state.env.humidityPct);
      const readLightPct = () => Math.round(state.env.lightPct);
      const readGasPpm = () => Math.round(state.env.gasPpm);
      const readPitchDeg = () => Math.round(state.env.imuPitch);
      const readRollDeg = () => Math.round(state.env.imuRoll);
      const readMotorDir = () => state.env.motorDir;
      const readPIR = () => state.env.pirMotion ? 1 : 0;

      const tone = (pin, freq) => {
        state.buzzerPin = Number(pin);
        state.buzzerFreq = Math.max(0, Number(freq) || 0);
        updateAudio(state.buzzerFreq);
        if (onUpdate) onUpdate(state);
      };
      const noTone = () => {
        state.buzzerFreq = 0;
        updateAudio(0);
        if (onUpdate) onUpdate(state);
      };

      const emitSerialLine = (line) => {
        state.serialLog.push(line);
        if (state.serialLog.length > 60) state.serialLog.shift();
        const plotFrame = parseSerialPlotLine(line, millis());
        if (plotFrame) {
          state.serialPlotSamples.push(plotFrame);
          if (state.serialPlotSamples.length > 200) state.serialPlotSamples.shift();
          state.serialPlotLabels = plotFrame.labels.slice();
        }
        if (onSerial) onSerial(line);
        if (onLog && onLog !== onSerial) onLog(line);
      };

      let serialLineBuf = '';
      const Serial = {
        begin(baud) {
          const line = `[Serial @ ${baud || 9600} baud]`;
          state.serialLog.push(line);
          if (state.serialLog.length > 60) state.serialLog.shift();
          if (onSerial) onSerial(line);
          if (onLog && onLog !== onSerial) onLog(line);
        },
        available() {
          return state.serialRxBuffer.length;
        },
        read() {
          return state.serialRxBuffer.length ? state.serialRxBuffer.shift() : -1;
        },
        peek() {
          return state.serialRxBuffer.length ? state.serialRxBuffer[0] : -1;
        },
        readString() {
          let str = '';
          while (state.serialRxBuffer.length) {
            str += String.fromCharCode(state.serialRxBuffer.shift());
          }
          return str;
        },
        readStringUntil(term) {
          const termCode = typeof term === 'number'
            ? term
            : (String(term || '\n').charCodeAt(0));
          let str = '';
          while (state.serialRxBuffer.length) {
            const b = state.serialRxBuffer.shift();
            if (b === termCode) break;
            str += String.fromCharCode(b);
          }
          return str;
        },
        parseInt() {
          while (state.serialRxBuffer.length) {
            const ch = String.fromCharCode(state.serialRxBuffer[0]);
            if (/[0-9+-]/.test(ch)) break;
            state.serialRxBuffer.shift();
          }
          let numStr = '';
          while (state.serialRxBuffer.length) {
            const ch = String.fromCharCode(state.serialRxBuffer[0]);
            if (numStr === '' && (ch === '+' || ch === '-')) {
              numStr += ch;
              state.serialRxBuffer.shift();
            } else if (/[0-9]/.test(ch)) {
              numStr += ch;
              state.serialRxBuffer.shift();
            } else {
              break;
            }
          }
          const parsed = parseInt(numStr, 10);
          return isNaN(parsed) ? 0 : parsed;
        },
        parseFloat() {
          while (state.serialRxBuffer.length) {
            const ch = String.fromCharCode(state.serialRxBuffer[0]);
            if (/[0-9.+-]/.test(ch)) break;
            state.serialRxBuffer.shift();
          }
          let numStr = '';
          let hasDot = false;
          while (state.serialRxBuffer.length) {
            const ch = String.fromCharCode(state.serialRxBuffer[0]);
            if (numStr === '' && (ch === '+' || ch === '-')) {
              numStr += ch;
              state.serialRxBuffer.shift();
            } else if (ch === '.' && !hasDot) {
              hasDot = true;
              numStr += ch;
              state.serialRxBuffer.shift();
            } else if (/[0-9]/.test(ch)) {
              numStr += ch;
              state.serialRxBuffer.shift();
            } else {
              break;
            }
          }
          const parsed = parseFloat(numStr);
          return isNaN(parsed) ? 0 : parsed;
        },
        print(val, fmt) {
          state.txBlinkUntil = performance.now() + 140;
          serialLineBuf += formatSerialValue(val, fmt);
        },
        println(val, fmt) {
          state.txBlinkUntil = performance.now() + 140;
          const tail = val !== undefined ? formatSerialValue(val, fmt) : '';
          const line = serialLineBuf + tail;
          serialLineBuf = '';
          emitSerialLine(line);
        }
      };

      const __createServo = () => {
        let attachedPin = 9;
        return {
          attach(pin) { attachedPin = Number(pin); state.servoAngles[attachedPin] = 90; },
          write(angle) {
            const a = Math.max(0, Math.min(180, Math.round(Number(angle) || 0)));
            state.servoAngles[attachedPin] = a;
            state.pwmOut[attachedPin] = Math.round(13 + (a / 180) * 20);
            syncCircuitImmediate();
            if (onUpdate) onUpdate(state);
          },
          writeMicroseconds(us) {
            const u = Math.max(1000, Math.min(2000, Math.round(Number(us) || 1000)));
            state.escUs = u;
            state.pwmOut[attachedPin] = Math.round(((u - 1000) / 1000) * 255);
            syncCircuitImmediate();
            if (onUpdate) onUpdate(state);
          }
        };
      };

      const __createLCD = () => ({
        begin() { state.lcdLines = ['                ', '                ']; },
        clear() { state.lcdLines = ['                ', '                ']; state.lcdCursor = { col: 0, row: 0 }; },
        setCursor(col, row) {
          state.lcdCursor.col = Math.max(0, Math.min(15, Number(col) || 0));
          state.lcdCursor.row = Math.max(0, Math.min(1, Number(row) || 0));
        },
        print(val) {
          const str = String(val);
          const r = state.lcdCursor.row;
          const line = (state.lcdLines[r] || '                ').padEnd(16, ' ');
          const c = state.lcdCursor.col;
          state.lcdLines[r] = (line.slice(0, c) + str + line.slice(c + str.length)).slice(0, 16);
          state.lcdCursor.col = Math.min(16, c + str.length);
        }
      });

      const __createOLED = () => ({
        begin() { state.oled = { title: 'OLED 128x64 I2C', lines: ['', '', ''], horizon: null }; },
        clearDisplay() { state.oled.lines = ['', '', '']; state.oled.horizon = null; },
        setTitle(t) { state.oled.title = String(t).slice(0, 20); },
        println(idx, txt) {
          const r = Math.max(0, Math.min(2, Number(idx) || 0));
          state.oled.lines[r] = String(txt).slice(0, 22);
        },
        drawHorizon(pitch, roll) { state.oled.horizon = { pitch: Number(pitch) || 0, roll: Number(roll) || 0 }; },
        display() {}
      });

      try {
        const jsBody = transpileSketch(code) + '\nreturn { setup: typeof setup === "function" ? setup : null, loop: typeof loop === "function" ? loop : null };';
        const factory = new Function(
          'HIGH', 'LOW', 'INPUT', 'OUTPUT', 'INPUT_PULLUP', 'LED_BUILTIN',
          'A0', 'A1', 'A2', 'A3', 'A4', 'A5',
          'DEC', 'HEX', 'OCT', 'BIN',
          '__delay', '__delayMicro', '__yield', 'millis', 'pinMode', 'digitalWrite', 'digitalRead',
          'analogWrite', 'analogRead', 'map', 'constrain', 'abs', 'min', 'max', 'round', 'sin', 'cos',
          'pulseIn', 'readUltrasonicCm', 'readTempC', 'readHumidity', 'readLightPct',
          'readGasPpm', 'readPitchDeg', 'readRollDeg', 'readMotorDir', 'readPIR',
          'tone', 'noTone', 'Serial', 'F', '__ardCast', '__createServo', '__createLCD', '__createOLED',
          jsBody
        );
        const fns = factory(
          HIGH, LOW, INPUT, OUTPUT, INPUT_PULLUP, LED_BUILTIN,
          A0, A1, A2, A3, A4, A5,
          DEC, HEX, OCT, BIN,
          __delay, __delayMicro, __yield, millis, pinMode, digitalWrite, digitalRead,
          analogWrite, analogRead, map, constrain, abs, min, max, round, sin, cos,
          pulseIn, readUltrasonicCm, readTempC, readHumidity, readLightPct,
          readGasPpm, readPitchDeg, readRollDeg, readMotorDir, readPIR,
          tone, noTone, Serial, F, __ardCast, __createServo, __createLCD, __createOLED
        );

        if (fns.setup) {
          runCtrl.inSingleStep = runCtrl.stepBudget > 0;
          await fns.setup();
          runCtrl.inSingleStep = false;
        }
        checkAbort();

        while (!runCtrl.aborted && myToken === runToken && state.running) {
          if (state.paused && runCtrl.stepBudget <= 0) {
            runCtrl.inSingleStep = false;
            flushStepWaiters(runCtrl);
            await waitPauseGate();
            checkAbort();
            continue;
          }

          if (runCtrl.stepBudget > 0) {
            runCtrl.inSingleStep = true;
            if (fns.loop) await fns.loop();
            checkAbort();
            state.stepCount += 1;
            runCtrl.stepBudget = Math.max(0, runCtrl.stepBudget - 1);
            runCtrl.inSingleStep = false;
            if (onUpdate) onUpdate(state);
            resolveOneStepWaiter(runCtrl);
            if (state.paused && runCtrl.stepBudget <= 0) {
              continue;
            }
          } else {
            runCtrl.inSingleStep = false;
            if (fns.loop) await fns.loop();
            checkAbort();
            state.stepCount += 1;
            if (state.paused && runCtrl.stepBudget > 0) {
              runCtrl.stepBudget = Math.max(0, runCtrl.stepBudget - 1);
              if (onUpdate) onUpdate(state);
              resolveOneStepWaiter(runCtrl);
              if (runCtrl.stepBudget <= 0) {
                continue;
              }
            } else {
              if (onUpdate) onUpdate(state);
              await __delay(35);
            }
          }
        }
      } catch (err) {
        if (err && err.message === '__SIM_STOPPED__') return;
        if (runCtrl.aborted || myToken !== runToken) return;
        runCtrl.inSingleStep = false;
        flushStepWaiters(runCtrl);
        state.running = false;
        state.paused = false;
        state.lastError = err ? String(err.message || err) : 'Sketch compile error';
        updateAudio(0);
        if (onError) onError(state.lastError);
      }
    }

    function runSketch(code, onSerial, onError) {
      activeLoopPromise = runSketchInternal(code, onSerial, onError, false, 0, null, null);
      return activeLoopPromise;
    }

    function load(code) {
      resetBoard();
      loadedCode = String(code || '');
      const res = compileSketch(loadedCode);
      const errDiag = res.diagnostics.find((d) => d.level === 'error');
      state.lastError = errDiag ? errDiag.message : null;
      return { ok: !errDiag, diagnostics: res.diagnostics };
    }

    function start(code) {
      const targetCode = code !== undefined ? code : loadedCode;
      const rxKeep = code === undefined ? state.serialRxBuffer.slice() : null;
      activeLoopPromise = runSketchInternal(targetCode, onLog, null, false, 0, null, rxKeep);
      return activeLoopPromise;
    }

    function pause() {
      if (state.running && !state.paused) {
        state.paused = true;
        pauseStartedMs = performance.now();
        updateAudio(0);
        if (onUpdate) onUpdate(state);
      }
    }

    function resume() {
      if (state.running && state.paused) {
        totalPausedMs += Math.max(0, performance.now() - pauseStartedMs);
        state.paused = false;
        flushPauseWaiters(activeRun, 'resume');
        updateAudio(state.buzzerFreq);
        if (onUpdate) onUpdate(state);
      }
    }

    function step() {
      return new Promise((resolve) => {
        if (!state.running || !activeRun) {
          const rxKeep = state.serialRxBuffer.slice();
          activeLoopPromise = runSketchInternal(loadedCode, onLog, null, true, 1, resolve, rxKeep);
        } else if (state.paused) {
          activeRun.stepWaiters.push(resolve);
          activeRun.stepBudget += 1;
          flushPauseWaiters(activeRun, 'step');
          wakeStepTimers(activeRun);
        } else {
          activeRun.stepWaiters.push(resolve);
          pause();
          activeRun.stepBudget += 1;
          flushPauseWaiters(activeRun, 'step');
          wakeStepTimers(activeRun);
        }
      });
    }

    function reset() {
      resetBoard();
    }

    return {
      state,
      runSketch,
      load,
      start,
      stop,
      pause,
      resume,
      step,
      reset,
      resetBoard,
      bindCircuit,
      sendSerialInput,
      sampleScope,
      setSound(on) { soundEnabled = !!on; if (!soundEnabled) updateAudio(0); },
      isSoundOn() { return soundEnabled; },
      PWM_PINS
    };
  }

  return {
    PWM_PINS,
    createBoardState,
    transpileSketch,
    compileSketch,
    createRunner
  };
})();
