# Thread Skills

Open **Info → Skills** in a BB thread to see the skill name, recorded state and event number for each request or load attempt. When a row links to a request, select the link to read the surrounding conversation. Select **Fetch statistics** under **Skill statistics** in the left sidebar or in the Info panel. Refresh reads newer events on demand. Totals cover the thread history, and the Info panel displays the latest 500 matching records.

![The Skills section of a BB thread’s Info tab lists requested and loaded skills with event numbers. Private thread details are redacted.](screenshots/thread-skills.png)

## Installation

Requires BB 0.50.1 or later with plugin SDK 0.6.157 or later in the 0.6 series. Install the tagged release with:

```sh
bb plugin install git:https://github.com/dionis-d/bb-plugin-thread-skills.git@v0.2.0
```

## Command line

```sh
bb plugin run thread-skills [thread-id]
```

Omit the ID inside a thread to inspect that thread. The command prints the latest 500 matching records. To inspect the evidence behind a row, start the thread log one event earlier. For example, for event 42, run:

```sh
bb thread log <thread-id> --json --after-seq 41 --limit 1
```

Providers differ in which tool calls and file reads they record. A skill loaded privately by a provider can be absent from both views.

## Development

With Node.js 24 and the BB CLI on your path, run:

```sh
npm ci
npm test
npm run typecheck
bb plugin build
```

Released under the [MIT License](LICENSE).
