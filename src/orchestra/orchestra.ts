import assert from "assert";
import { createJiti } from "jiti";
import { resolve } from "path";

import { Environments, MaybeValue, OrchestraConfig, resolveValue } from "./config";

const jiti = createJiti(__filename);

export const ORCHESTRA_CONFIG_FILENAME = "orchestra.config.ts";

export class Orchestra<E extends Environments> {
	public static async fromDirectory(directoryPath: string): Promise<Orchestra<never>> {
		return await Orchestra.fromFileConfig(resolve(directoryPath, ORCHESTRA_CONFIG_FILENAME));
	}

	public static async fromFileConfig(filePath: string): Promise<Orchestra<never>> {
		const config = await jiti.import(resolve(filePath), {
			default: true,
		});

		return new Orchestra(config as OrchestraConfig<never>);
	}

	public readonly environment: keyof E;

	constructor(public readonly config: OrchestraConfig<E>) {
		for (const [environmentName, environmentConfig] of Object.entries(config.environments)) {
			if (this!.environment) continue;
			const NODE_ENV = process.env.NODE_ENV ?? "unknown";
			if (environmentConfig.default) {
				this.environment = environmentName;
			} else if (NODE_ENV == environmentConfig.nodeEnv) {
				this.environment = environmentName;
			}
		}
		assert(this!.environment, `Orchestra confiag is invalid, no default or otherwise valid environments provided`);
	}

	public async runScripts(scriptName: string, argv?: string[]) {
		await this.resolveConfig(this.config.scripts?.prepare)?.(this, undefined, argv);

		await this.resolveConfig(this.config.scripts?.[scriptName])?.(this, undefined, argv);

		for (const place of this.config.places) {
			await this.resolveConfig(place.scripts[scriptName])?.(this, place, argv);
		}
	}

	public resolveConfig<T>(config: MaybeValue<E, T>): T {
		return resolveValue(config, this);
	}
}
