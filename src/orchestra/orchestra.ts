import assert from "assert";
import { createJiti } from "jiti";
import { resolve } from "path";

import { Environments, MaybeValue, OrchestraConfig, resolveValue, Script, ScriptCallback, PlaceConfig } from "./config";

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

	public async runScripts(scriptName: string, argv?: string[]): Promise<boolean> {
		const firstScript = this.findFirstScript(scriptName);
		if (!firstScript) return false;

		let skipPrepare = false;
		if (typeof firstScript !== "function") skipPrepare = firstScript[0].skipPrepare;
		if (!skipPrepare) await this.runScript(this.resolveConfig(this.config.scripts?.prepare), undefined, argv);

		await this.runScript(this.resolveConfig(this.config.scripts?.[scriptName]), undefined, argv);

		for (const place of this.config.places) {
			await this.runScript(this.resolveConfig(place.scripts?.[scriptName]), place, argv);
		}

		return true;
	}

	public resolveConfig<T>(config: MaybeValue<E, T>): T {
		return resolveValue(config, this);
	}

	private findFirstScript(targetScriptName: string): Script<E, unknown> | undefined {
		if (this.config.scripts) {
			for (const [scriptName, script] of Object.entries(this.config.scripts)) {
				if (targetScriptName == scriptName) return this.resolveConfig(script);
			}
		}

		for (const place of Object.values(this.config.places)) {
			if (!place.scripts) continue;
			for (const [scriptName, script] of Object.entries(place.scripts)) {
				if (targetScriptName == scriptName) return this.resolveConfig(script);
			}
		}

		return undefined;
	}

	private async runScript<T>(
		script?: Script<E, T>,
		place?: PlaceConfig<E>,
		argv: string[] = [],
	): Promise<[boolean, T | undefined]> {
		if (!script) return [false, undefined];
		let callback: ScriptCallback<E, T>;
		if (typeof script === "function") callback = script;
		else callback = script[1];

		return [true, await callback(this, place, argv)];
	}
}
