# Thread Skills

See which skills a BB thread requested, which ones loaded, and where a read failed. Open **Info → Skills** in a thread to follow each record back to its request. The panel checks for new events every five seconds.

## Installation

Requires BB 0.50.1 or later with plugin SDK 0.6.157 or later in the 0.6 series. Install the tagged release with:

```sh
bb plugin install git:https://github.com/dionis-d/bb-plugin-thread-skills.git@v0.1.0
```

## Command line

```sh
bb plugin run thread-skills [thread-id]
```

Omit the ID inside a thread to inspect that thread. The command prints the latest 500 matching records. Each row includes an event number. Providers vary in which skill invocations and file reads they record, so the history can be incomplete.

## Development

With Node.js 24 and the BB CLI on your path, run:

```sh
npm ci
npm test
npm run typecheck
bb plugin build
```

Released under the [MIT License](LICENSE).
