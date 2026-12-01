// Prints the system prompt so it can be reviewed before deploying: npm run prompt
import { portfolio } from "./portfolio";
import { buildSystemPrompt } from "./prompt";

console.log(buildSystemPrompt(portfolio));
