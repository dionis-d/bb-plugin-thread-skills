If you asked an agent to use a skill, open **Info → Skills**, select **Fetch statistics**, and look for its name. You may see separate rows for the original request and for a later attempt to read the instructions. A request link, when available, takes you back to the conversation.

## Read the evidence

- **Requested** means BB recorded a skill mention in the input.
- **Loaded** means the history contains a skill instruction block, a successful skill invocation or evidence that the instructions were read.
- **Failed** marks a recorded failure while trying to load a skill.

Each row includes the event number that supplied the evidence. To inspect event 42, for example, use `bb thread log <thread-id> --json --after-seq 41 --limit 1`. Providers can inject instructions privately, so some loads leave no visible record.

## Inspect from the terminal

Run `bb plugin run thread-skills` in a thread, or supply a thread ID. The command returns the latest 500 matching records. Both views read BB's existing history and require no additional account or external service.
