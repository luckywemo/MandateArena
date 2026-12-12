# Mandate Arena

A 14 day Nigerian presidential campaign game linked to The Mandate.

Mandate Arena is only a game for entertainment, nothing more. It is not an official election, not affiliated with INEC, any political party, or any candidate. Votes, points, $MDT points and funds in the game are fictional game values only.

## The game

- Unique UX, three ideas combined:
  1. The Campaign Trail: a Nigeria 6 zone map journey. Your convoy travels to one zone each day, rival convoys move daily, zones change colour by leader.
  2. Inside the Ballot Box: the Mandate ballot box logo is your vote meter. It fills as support grows, paper ballots drop in on gains, it shakes on attacks, and it opens on election day.
  3. Live Election Studio: a live ticker, zones reporting in like election night, debate nights on a studio stage, breaking news alerts for live X campaign posts, and TV style lower third results.
- Campaign season is 14 days. One main move per day: rally, debate, promise, fundraise, endorsement or attack ad.
- Fresh energy and a daily top up. Rivals and surprise events move daily. Miss a day and rivals gain ground and your streak resets.
- Streak rewards at 3, 7 and 14 days in a row.
- Starting money is ₦1,000,000,000 for every player. Mandate holders who self declare start on ₦1.25bn.
- Fair start: all 7 candidates start equal at about 14.3 percent nationally, strong at home, weak in one zone, one unique trait each. Randomization is kept.
- Live campaign on X is another way to campaign. Every engagement counts with no cap. Popularity gives an edge, and that is fair. 1 engagement equals 1 vote and 1 $MDT point.
- Proof of post X verification. Only verified handles count for prize ranks.
- Terms and Conditions must be ticked before signup.

## Tech

- Next.js 14, React 18
- Vercel for hosting
- Supabase Postgres for the shared leaderboard, verification, challenges and X campaign posts
- FxTwitter public post data, with VxTwitter fallback, for X verification and engagement counting
- Demo mode: if Supabase environment variables are missing, the game still runs and clearly shows that the leaderboard is local only. In demo mode a Simulate Tomorrow button appears after your daily move so the full 14 days can be tested. That button disappears when Supabase is connected.

## Deploy to Vercel, step by step

### 1. Create the Supabase database

1. Go to supabase.com and create a free account and a new project.
2. In the project, open SQL Editor.
3. Open `supabase/schema.sql` in this project, copy all of it, paste it into the SQL Editor, and run it.
4. Go to Project Settings, then API.
5. Copy the Project URL. This is your `SUPABASE_URL`.
6. Copy the service role key. This is your `SUPABASE_SERVICE_ROLE_KEY`.
7. Keep the service role key secret. Never put it in GitHub, never share it in chat, and never put it in client code. This app only uses it in server API routes.

### 2. Push the code to GitHub

1. Create a new GitHub repository, for example `mandate-arena`.
2. Push this project folder to that repository. Do not push `node_modules`, `.next`, or any real `.env` file. The included `.gitignore` already covers those.

Example:

```bash
git init
git add .
git commit -m "Mandate Arena 14 day campaign game"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/mandate-arena.git
git push -u origin main
```

### 3. Import into Vercel

1. Go to vercel.com and sign in, ideally with the same account that hosts LuckyMilitia.
2. Click Add New, then Project.
3. Import the `mandate-arena` GitHub repository.
4. Framework preset should be Next.js. Leave build settings as the defaults.
5. Before deploying, open Environment Variables and add:
   - `SUPABASE_URL` with your Supabase Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` with your Supabase service role key
6. Click Deploy.
7. When the build finishes, Vercel gives you a public URL, for example `https://mandate-arena.vercel.app`. That exact URL depends on availability and your Vercel account. Share that URL on X.

### 4. Test the live site

1. Open the public URL on your phone.
2. Tick the Terms box, save your X handle, and verify it by posting your VERIFY code with #MandateArena.
3. Get your campaign code, post a campaign post with the code and #MandateArena, paste the link back, and check engagements count.
4. Start Day 1, travel to a zone, make one move, and check the map, ballot box, ticker and studio update.
5. Check the Leaderboard tab. It should no longer show the demo mode banner. If the demo banner still shows, the Supabase environment variables are missing or wrong in Vercel. Fix them and redeploy.

### 5. Custom domain, optional

In Vercel, open the project, go to Settings, then Domains, and add your domain. Follow the DNS instructions Vercel shows. The game works on the free Vercel URL without a custom domain.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without Supabase variables it runs in demo mode.

Production build check:

```bash
npm run build
npm start
```

## Environment variables

See `.env.example`.

```text
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

Never commit real keys.
