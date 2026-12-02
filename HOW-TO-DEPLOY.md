# StudySpark AI on Netlify - beginner steps

## What you need (all free to create)
1. A GitHub account (github.com)
2. Your Netlify account (netlify.com)
3. An Anthropic API key (console.anthropic.com -> API Keys). It starts with sk-ant-. Add a little credit and set a monthly spending limit.

## Steps
1. Unzip this folder on your computer.
2. GitHub: click "+" -> "New repository", name it studyspark-ai, keep it Private, click Create.
3. On the new repository page click "uploading an existing file". Open the unzipped folder and drag ALL of its contents
   (public, netlify, package.json, netlify.toml, .gitignore) into the page. Keep the folders as they are. Click "Commit changes".
4. Netlify: "Add new site" -> "Import an existing project" -> GitHub -> choose studyspark-ai. Leave build settings as they are. Click Deploy.
   (If you already have a site: Site configuration -> Build & deploy -> Link repository, then pick studyspark-ai.)
5. Add the secret key: Site configuration -> Environment variables -> Add a variable
   - Key: ANTHROPIC_API_KEY   Value: your sk-ant-... key   (choose all scopes, mark as secret if offered)
   Optional: DAILY_LIMIT (AI requests per visitor per day, default 40) and MODEL (default claude-haiku-5-5).
6. Deploys -> Trigger deploy -> Deploy site. Wait until it says Published.
7. Open your Netlify link and try Notes, Quiz and Tutor. Anyone with the link can now use it, no Claude login needed.

## If something goes wrong
- "AI is busy": Netlify -> Logs -> Functions -> ai. A wrong or missing key, or no Anthropic credit, shows up there.
- After adding or changing the key you must deploy again (step 6).
- Do not put your key in any file or in GitHub. It belongs only in Netlify's Environment variables.
