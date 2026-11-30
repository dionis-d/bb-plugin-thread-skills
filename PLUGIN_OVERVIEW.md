When a thread mentions a skill, open **Info → Skills** to see what happened next. Each row names the skill, shows its recorded state and gives the event number. Follow the request link, when available, to read the turn in context.

## Read the evidence

- **Requested** means BB recorded a skill mention in the input.
- **Loaded** means the history contains a skill instruction block, a successful skill invocation or evidence that the instructions were read.
- **Failed** marks a recorded failure while trying to load a skill.

The panel scans the thread when opened and checks for new events every five seconds. Providers can inject instructions privately, so some loads leave no visible record.

## Inspect from the terminal

Run `bb plugin run thread-skills` in a thread, or supply a thread ID. The command returns the latest 500 matching records. The plugin reads BB's existing history and requires no additional account or external service.
