# StudySpark AI on Netlify

## How the project is laid out
- `public/index.html` is the app students see.
- `netlify/functions/ai.mjs` is the AI backend (`/api/ai`): notes, quizzes, flashcards, slides, tutor and photo help.
- `netlify/functions/feedback.mjs` is the shared feedback wall (`/api/feedback`).
- Keep files in these folders. If they sit at the top level of the repository, the site and its AI will not work.

## AI setup
The AI runs through Netlify AI Gateway, so you do not need your own Anthropic API key.
Usage is paid for with your Netlify credits.

Optional environment variables:
- `DAILY_LIMIT`: AI requests per visitor per day (default 40).
- `MODEL`: the Claude model to use (default `claude-haiku-5-5`).

## Deploying
Push changes to the `main` branch on GitHub and Netlify deploys them automatically.

## If something goes wrong
- "The AI could not answer right now": check the function logs for `ai` on Netlify.
- "Daily AI limit reached": that visitor has used up the daily limit. Raise `DAILY_LIMIT` if needed.
- If you add your own `ANTHROPIC_API_KEY`, Netlify uses it instead of AI Gateway. Never put a key in any file or on GitHub.
