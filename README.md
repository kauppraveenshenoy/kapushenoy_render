# kapushenoy.com — Official Website Suite of Dr. Praveen Shenoy K

All 7 interactive sites packaged for **1 single Render Static Site** ($0/month, instant CDN, no sleep):

- `/` — Main Academic Hub (`kapushenoy.com`)
- `/play/` — Standard 1 & Standard 2 Classroom Games (5 live 2-team touchscreen games)
- `/learn/` — 6 Interactive Engineering Visual Labs (Circuits, Beam, Fourier, Calculus, Airfoil Wind Tunnel, Smart MRE Vibration) + 2-Team Quiz Battle
- `/research/` — Published Research Papers & 2 Indian Patents
- `/tools/` — 6 Engineering Calculators (Airfoil Lift & Drag, Reynolds Number, Gear Ratio, Beam Stress, VTU/AICTE CGPA & SGPA, Unit Converter)
- `/mentor/` — Student Mentorship (Project Ideas Finder, IIC Startup Pitch Builder, Viva Simulator, Paper & Patent Roadmap)
- `/beyond/` — Essays & Curated Reading Shelf

## Quick Deploy to Render (3 Minutes)
1. Upload all files & folders in this package to a GitHub repository (e.g., `kapushenoy-site`).
2. In **Render Dashboard** → click **New +** → **Static Site** → connect your GitHub repo:
   - **Build Command:** *(leave blank)*
   - **Publish Directory:** `.`
   - Click **Create Static Site**.
3. Attach `kapushenoy.com` under **Settings → Custom Domains** on Render, then update the single CNAME/A record in Cloudflare DNS (keeping Cloudflare's orange proxy cloud ON so your Zero Trust email lock stays active!).
