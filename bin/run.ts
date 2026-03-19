import yargs, { CommandModule } from "yargs";

import packageDef from "../package.json";
import { commands } from "../src";

const run = yargs(process.argv.slice(2));
run.usage(`orchestra v${packageDef.version}`);
for (const command of commands) {
	run.command(command as CommandModule);
}

// eslint-disable-next-line @typescript-eslint/no-unused-expressions
run.demandCommand(1, "You need at least one command before moving on").help().argv;
