import { isAbsolute, join } from "node:path";
import * as process from "node:process";
import { ArgumentsCamelCase, Argv } from "yargs";

import { logger } from "../logger";
import { Orchestra, ORCHESTRA_CONFIG_FILENAME } from "../orchestra";

interface RunArgv {
	script: string;
	config: string;
}

export const command = "run <script>";
export const describe = "Runs build scripts for all orchestrated places.";

export function builder(yargs: Argv<RunArgv>): Argv {
	return yargs
		.positional("script", {
			type: "string",
			description: "script name",
		})
		.option("config", {
			type: "string",
			alias: "c",
			description: "Path to the orchestra config file",
			default: `${ORCHESTRA_CONFIG_FILENAME}`,
		})
		.coerce("config", (value: string) => {
			if (isAbsolute(value)) {
				return value;
			}
			return join(process.cwd(), value);
		});
}

export async function handler(argv: ArgumentsCamelCase<RunArgv>) {
	const delimiterIndex = process.argv.findIndex((arg) => arg == "--");
	const delimitedArgv = delimiterIndex !== -1 ? process.argv.slice(delimiterIndex + 1) : undefined;
	const orchestra = await Orchestra.fromFileConfig(argv.config).catch(() => {
		logger.error(`Failed to find config file at ${argv.config}`);
		process.exit(1);
	});

	const anyScriptRan = await orchestra.runScripts(argv.script, delimitedArgv).catch((err) => {
		const formattedErr = typeof err == "number" ? `exit code ${err}` : err;
		logger.error(`Failed to run script: ${formattedErr}`);
		process.exit(typeof err == "number" ? err : 1);
	});

	if (!anyScriptRan) {
		logger.error(`No scripts by the name of "${argv.script}" found`);
		process.exit(1);
	}
}
