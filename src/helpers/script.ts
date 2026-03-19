import { spawn } from "child_process";
import { resolve } from "path";

import { Environments, PlaceConfig, Script, val, Value } from "../orchestra/config";
import { Orchestra } from "../orchestra/orchestra";

function generateEnv<E extends Environments>(orchestra: Orchestra<E>, place: PlaceConfig<E>): Record<string, string> {
	return {
		...process.env,
		RELEASE_NUMBER: orchestra.resolveConfig(orchestra.config.releaseNumber),
		RELEASE_NAME: orchestra.resolveConfig(orchestra.config.releaseName),
		PLACE_ID: orchestra.resolveConfig(place.placeId)?.toString(),
		EXPERIENCE_ID: orchestra.resolveConfig(place.experienceId)?.toString(),
	};
}

export function sh<E extends Environments>(cmd: string, cwdPlaceRoot = true): Value<E, Script<E>> {
	return val((orchestra, place) => {
		const child = spawn(`${cmd}`, [], {
			cwd: cwdPlaceRoot ? resolve(orchestra.resolveConfig(place.rootDir)) : undefined,
			stdio: "inherit",
			env: generateEnv(orchestra, place),
		});
		child.on("exit", (code) => {
			if (code !== 0) process.exit(code);
		});
	});
}

export function script<E extends Environments>(path: string, cwdPlaceRoot = true): Value<E, Script<E>> {
	return val((orchestra, place) => {
		const child = spawn(`${resolve(path)}`, [], {
			cwd: cwdPlaceRoot ? resolve(orchestra.resolveConfig(place.rootDir)) : undefined,
			stdio: "inherit",
			env: generateEnv(orchestra, place),
		});

		child.on("exit", (code) => {
			if (code !== 0) process.exit(code);
		});
	});
}
