FARM J.A.R.V.I.S. V2.0 - ONLINE ACCOUNTS (NEW PROJECT GUIDE)
(c) Junior Keche. All rights reserved.   Support: +263 78 770 7748

WHAT IS NEW IN THIS PROJECT
  A farmer creates an account once, then logs in on ANY phone or computer with the same
  username and password. Records (sales, stock, tasks, price log, notes) follow the account.
  Accounts and records are stored on your Netlify site (Netlify Blobs). Passwords are scrambled
  (hashed) on the server, so nobody can read them, not even you.

FILES (keep this structure, upload ALL of it)
  index.html  sw.js  manifest.webmanifest  config.js  data.js  netlify.toml  package.json
  updates.json  jobs.json  logistics.json  prices.json  knowledge.json
  icons/   images/
  netlify/functions/  ask.js  weather.js  auth.mjs  data.mjs
  netlify/lib/auth.mjs
  admin.html   (your private page for resetting passwords)

================================================
PART A - NEW GITHUB REPOSITORY
================================================
 1. Unzip this file. Open the folder. You will see index.html, netlify, icons ...
 2. On github.com tap New repository. Name it farm-jarvis-v2. Choose Public. Create.
 3. Tap "uploading an existing file".
 4. Press Ctrl+A inside the unzipped folder and DRAG everything onto the page
    (drag the things inside, not the outer folder). Wait until all have loaded.
 5. Tap Commit changes. Check the list shows index.html, package.json, netlify, icons, images.

================================================
PART B - NEW NETLIFY PROJECT
================================================
 1. app.netlify.com > Add new project > Import an existing project > GitHub > farm-jarvis-v2.
 2. Leave Build command empty. Publish directory: .  Functions directory: netlify/functions
 3. Tap Deploy. Wait for Published.
 4. Project configuration > Change project name (for example farmjarvis-zw).
 Use a Git import (not drag and drop), because the account functions need package.json.

================================================
PART C - TURN ON THE AI (Jarvis answers, photo help, web search)
================================================
 HOW TO GET THE API KEY
 1. Go to console.anthropic.com and sign up (email or Google). Verify your email.
    This is separate from the Claude chat app and its subscription.
 2. Open Billing (Plans and Billing). Add a payment card and buy credits (the minimum is
    about 5 US dollars). The AI will not answer until there are credits.
    If your card is refused, check that your country and card type are supported.
 3. Still in the console open Limits (or Billing > Spend limits) and set a MONTHLY spending
    limit you are happy with. This protects you if a video goes viral.
 4. Open Settings > API keys > Create key. Name it (for example farmjarvis), choose the
    workspace, and tap Add.
 5. COPY THE KEY NOW. It starts with sk-ant- and is shown only once. Treat it like a bank
    PIN. Never put it in index.html, GitHub, WhatsApp or screenshots. If it leaks, delete the
    key in the console and create a new one.
 Menu names change sometimes, so they may look a little different.

 ADD THE KEY TO YOUR SITE
 1. Netlify > Project configuration > Environment variables > Add a variable:
        ANTHROPIC_API_KEY = your key
 2. Deploys > Trigger deploy > Deploy site.
 3. Open the site and ask Jarvis a question to test it.
 (Accounts do NOT need this key. The login secret is created automatically.)

================================================
PART C2 - TURN ON PASSWORD RESET (admin key)
================================================
 1. Make up a long secret phrase only you know (20 or more letters and numbers).
 2. Netlify > Project configuration > Environment variables > Add:
        ADMIN_KEY = your secret phrase
 3. Deploys > Trigger deploy > Deploy site.

HOW TO RESET A FARMER'S PASSWORD
 1. The farmer taps Forgot password on the login screen, then taps "Ask support for a code on
    WhatsApp". You receive a message with their username.
 2. Make sure it is really them (for example the message comes from their own number).
 3. Open  https://YOUR-SITE.netlify.app/admin.html  type your ADMIN_KEY and their username.
    Tap Create reset code. Copy the message and send it to the farmer.
 4. The farmer enters username + code + a new password on the Forgot password screen.
    The code works once and for 30 minutes. All their other devices are signed out.
 Keep admin.html private: do not share its link or your ADMIN_KEY.

================================================
PART D - TEST THE LOGIN ON TWO DEVICES
================================================
 1. Phone 1: open the site, tap New farmer? Create account, then add a sale or a stock item.
 2. Wait a few seconds until More/Help shows "Synced".
 3. Phone 2 (or a computer): open the same link, log in with the SAME username and password.
    You should see the same records.
 4. If a phone has no internet, the app keeps your changes and syncs when it is online again.

NOTES
  - Usernames: 3 to 30 letters, numbers, dot, dash or underscore. Password: 6 or more.
  - Too many wrong tries locks that username for 15 minutes.
  - Forgot password: use the reset steps in Part C2.
  - Changing a password signs out the other devices. The phone that changed it stays signed in.
  - When a farmer logs out, their records are removed from that phone (they stay in the cloud).
  - You now store farmers' data. Keep your Netlify and GitHub passwords safe, turn on
    two-step login, and tell farmers what you store.
  - If the server cannot be reached (preview windows, no internet) the app still works
    on that device only, and says so in Help.
  - Netlify Blobs has free-plan limits. Check Netlify's current plans if many farmers join.

================================================
UPDATING CONTENT WITHOUT CODE (same as before)
================================================
  updates.json   farm news          jobs.json       job offers (empty at start)
  logistics.json transport firms    prices.json     posted market prices
  knowledge.json approved tips
  On GitHub open the file > pencil > edit > Commit changes. Keep [ ] and commas between items.
  Optional Google Forms and Sheets and Gmail alerts: see config.js and Setup_Guides.txt.
  SUPPORT NUMBER in the app: search index.html for 263787707748 to change it.
  After you change files, edit sw.js and raise the number in "farm-jarvis-v8" so phones update.


NEW: Plant water stress (Home > Plant water stress): leaf photo check, CWSI from an infrared thermometer, leaf RWC lab calculator, soil feel guide and plant log. Raise the number in sw.js (farm-jarvis-v9) after changing files.


================================================
SHARED BOARD: FARMERS SEE EACH OTHER'S POSTS (NEW)
================================================
What it does (needs the online account, so farmers are logged in):
  - Share knowledge: Home > Share knowledge > "Share with all farmers". Other farmers see it on
    their own phones (tap Refresh to load new posts).
  - Post a job: Home > Farm jobs > Post a farm job. Jobs wait for YOUR approval, then everyone sees them.
  - Share a price: tick "Share this price with other farmers" when logging a market price.
    Other farmers see it next to that crop and in "Prices shared by farmers".
  - Updates from you: post news in admin.html; it shows under Farm updates on every Home screen.

Your job as admin (open /admin.html, type your admin key):
  - "Check posts from farmers" > Waiting for approval > Load posts > Approve or Remove.
  - Posts reported by 3 different farmers are hidden automatically. Look at them under
    "Reported and hidden", then Approve (restore) or Remove. You can also Ban a poster.
  - Posts are never emailed to you, so open the admin page now and then (once a day is good).

Safety rules built in:
  - Only logged-in farmers can post or read. Only the first name is shown, never the username.
  - Limit of 8 posts per farmer per day. A banned farmer cannot post.
  - Prices older than 30 days and jobs older than 60 days drop off the lists. The lists show the newest posts.
  - Job posts wait for approval. To publish jobs at once, add the Netlify variable POSTS_APPROVAL = off
    and redeploy. (Not recommended: it makes job scams easier.)
  - Shared prices and tips are NOT checked for accuracy. The app tells farmers to confirm first.
  - Farmers who are on a device-only account (server unreachable) cannot post, and are told why.

Files to upload after this update (replace the old ones):
  index.html  sw.js  README.txt  admin.html  netlify/functions/community.mjs
  (then Netlify: Deploys > Trigger deploy > Deploy site, wait for Published, refresh the site twice)


================================================
JOB CATEGORIES, CONTRACTS AND PAY (NEW)
================================================
Every job now has: Category, Contract, Pay type and an optional Pay amount.
  Category : Office and admin | Practical farm work | Skilled and technical | Driver and transport | Management | Other
  Contract : Full time | Part time | Contract | Seasonal | Casual or daily
  Pay type : Monthly salary | Weekly wage | Daily wage | Per task or piece rate | Commission or share | Unpaid or volunteer | To be agreed
  Pay amount: free text, for example "$150 per month" or "$5 per day".
Farmers filter the Farm jobs list by Category, Contract and Pay type (Home > Farm jobs).
If you use Google Forms/Sheets for jobs, add the columns: Category, Contract, Pay type, Pay amount.
In jobs.json you can add "category", "type", "payType" and "pay" to each job (same words as above).
Upload after this update: index.html, sw.js, README.txt, admin.html, netlify/functions/community.mjs
