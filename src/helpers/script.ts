import { spawn } from "child_process";
import { resolve } from "path";

import { Environments, PlaceConfig, Script, Value } from "../orchestra/config";
import { Orchestra } from "../orchestra/orchestra";

interface SpawnConfig {
	/**
	 * Whether to wait until the process exits before continuing to the next script
	 */
	waitForExit: boolean;
	/**
	 * Whether to ignore a non-zero exit code
	 */
	ignoreNonZeroExitCode: boolean;
	/**
	 * Whether to skip the prepare script before running this process
	 */
	skipPrepare: boolean;
	/**
	 * Additional arguments to pass to the process
	 */
	argv: string[];
}

const DEFAULT_SPAWN_CONFIG: SpawnConfig = {
	waitForExit: true,
	ignoreNonZeroExitCode: false,
	skipPrepare: false,
	argv: [],
};

function generateEnv<E extends Environments>(
	orchestra: Orchestra<E>,
	place?: PlaceConfig<E>,
): Record<string, string | undefined> {
	return {
		...process.env,
		ORCHESTRA_DIR: resolve("."),
		RELEASE_NUMBER: orchestra.resolveConfig(orchestra.config.releaseNumber),
		RELEASE_NAME: orchestra.resolveConfig(orchestra.config.releaseName),
		PLACE_ID: place && orchestra.resolveConfig(place.placeId)?.toString(),
		EXPERIENCE_ID: place && orchestra.resolveConfig(place.experienceId)?.toString(),
	};
}

export function sh<E extends Environments>(cmd: string, config: Partial<SpawnConfig> = {}): Value<E, Script<E>> {
	const fullConfig = {
		...DEFAULT_SPAWN_CONFIG,
		...config,
	};

	const scriptCallback: Script<E> = (orchestra, place, argv = []) => {
		return new Promise<void>((resolvePromise, reject) => {
			const child = spawn(`${cmd}`, [...argv, ...fullConfig.argv], {
				cwd: place ? resolve(orchestra.resolveConfig(place.rootDir)) : undefined,
				stdio: "inherit",
				env: generateEnv(orchestra, place),
			});
			if (fullConfig.waitForExit) {
				child.on("exit", (code) => {
					if (code !== 0 && !fullConfig.ignoreNonZeroExitCode) reject(code);
					resolvePromise();
				});
			} else {
				resolvePromise();
			}
		});
	};

	return () => [
		{
			skipPrepare: fullConfig.skipPrepare,
		},
		scriptCallback,
	];
}
export function script<E extends Environments>(path: string, config: Partial<SpawnConfig> = {}): Value<E, Script<E>> {
	return sh(`${resolve(path)}`, config);
}
