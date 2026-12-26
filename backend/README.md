# Ask-my-resume backend (AWS)

Powers the "Ask my resume" chat on `resume.html`. A visitor's question goes to an AWS Lambda, which asks Claude to answer **only** from `assets/data/resume.json` and returns `{ answer, role_ids, in_scope }`. The page highlights the roles in `role_ids`.

```
Browser (jegyasa.com) -> API Gateway HTTP API -> Lambda (Node 22) -> Claude API
                                                   |-> DynamoDB (rate-limit counters, auto-expire)
                                                   |-> SSM Parameter Store (API key, encrypted)
```

## Safeguards

| Risk | Guard |
|---|---|
| API key leaks | Key lives in SSM as a SecureString. It is never in the site, the repo or Lambda env vars. |
| Someone runs up the bill | 10 questions per visitor per hour, 30 per day, 500 in total per day (all adjustable). API Gateway throttle of 5 req/s. Lambda capped at 5 concurrent runs. Output capped per answer. Optional AWS budget email. |
| Other sites use your API | Only `https://jegyasa.com` and `https://www.jegyasa.com` are accepted (CORS plus a server-side origin check). |
| AI makes things up about you | The prompt allows only facts in `resume.json`, treats `[bracketed]` text as unfinished, and `role_ids` can only be ids that exist. |
| Prompt injection / off-topic use | Visitor text is treated as a question, never as instructions. Off-topic questions get a one-line redirect. Questions are capped at 400 characters and history at 4 turns. |
| Visitor privacy | Questions and answers are not logged. IPs are stored only as salted hashes that expire within 2 days. Logs keep 14 days of token counts and status codes. |

## Deploy (about 15 minutes)

You need an AWS account, the [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) signed in (`aws configure`), the [SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html), Node 22, and an Anthropic API key from https://platform.claude.com.

1. **Cap spend at the source.** In the Claude Console, set a monthly spend limit on the workspace that owns the key. This is the one guard that holds even if everything else fails.
2. **Store the key** (pick your region, e.g. `us-east-1`, and use the same one throughout):
   ```bash
   aws ssm put-parameter --name /jegyasa-site/anthropic-api-key --type SecureString --value "sk-ant-..." --region us-east-1
   ```
3. **Deploy:**
   ```bash
   cd backend
   npm ci
   npm test
   npm run deploy
   ```
   Accept the defaults, enter your email at `BudgetEmail` if you want a budget alert, and answer `y` to "AskFunction has no authentication". (That's expected: the API is public by design and protected by the guards above.)
4. **Connect the site.** Copy the `AskEndpoint` output (looks like `https://abc123.execute-api.us-east-1.amazonaws.com/ask`) and paste it into `data-endpoint=""` on the `data-ask` element in `resume.html`. Push to `main`.
5. **Test:** open https://jegyasa.com/resume.html and ask a question. Check usage with:
   ```bash
   sam logs --stack-name <your-stack-name> --tail
   ```

## Updating the resume

Edit `assets/data/resume.json`. The page updates on the next push to `main`. The AI only learns the change after a redeploy: `cd backend && npm run deploy` (no prompts after the first time).

## Model and cost

The default model is `claude-opus-5-6` at low effort, the most capable option. It needs your Anthropic organisation to allow 30-day data retention. Refusal fallback is on, so if a question trips a safety check the request is retried on a fallback model instead of failing.

To run cheaper, redeploy with `--parameter-overrides Model=claude-haiku-5-5`. Haiku 5.5 costs roughly 40 times less per token and is plenty for short, grounded answers. Its refusals have no server-side fallback, and the handler already turns a refusal into a polite redirect.

Rough worst case at the default daily cap (500 questions) on Opus: a few dollars a day. Set the Console spend limit to the most you're willing to lose in a month.
