import { Orchestra } from "./orchestra";

/**
 * A value that is resolved using the Orchestra context
 */
export type Value<E extends Environments, T> = (orchestra: Orchestra<E>) => T;

/**
 * Allow either a raw value or a computed one
 */
export type MaybeValue<E extends Environments, T> = T | Value<E, T>;

/**
 * Resolve a MaybeValue at runtime
 */
export function resolveValue<E extends Environments, T>(value: MaybeValue<E, T>, orchestra: Orchestra<E>): T {
	return typeof value === "function" ? (value as Value<E, T>)(orchestra) : value;
}

/**
 * Helper to wrap static values
 */
export function val<E extends Environments, T>(value: T): Value<E, T> {
	return () => value;
}

/**
 * Environment-based value helper
 */
export function env<V extends Record<string, unknown>>(values: V) {
	return <E extends { [K in keyof V]: EnvironmentConfig }>(orchestra: Orchestra<E>): V[keyof V] => {
		return values[orchestra.environment as keyof V];
	};
}

export interface ScriptConfig {
	skipPrepare: boolean;
}

export type ScriptCallback<E extends Environments, T = void> = (
	orchestra: Orchestra<E>,
	place?: PlaceConfig<E>,
	argv?: string[],
) => Promise<T> | T;

export type Script<E extends Environments, T = void> = [ScriptConfig, ScriptCallback<E, T>] | ScriptCallback<E, T>;

/**
 * A configuration for a place managed by an Orchestra
 */
export interface PlaceConfig<E extends Environments> {
	rootDir: MaybeValue<E, string>;
	placeId: MaybeValue<E, number>;
	experienceId: MaybeValue<E, number>;

	scripts: {
		/**
		 * A callback that runs when this place is built by the Orchestra
		 */
		[k: string]: MaybeValue<E, Script<E>>;
	};
}

/**
 * A configuration for a specific environment within an Orchestra
 */
export interface EnvironmentConfig {
	/**
	 * Whether to use this environment as the default if no other environments are chosen
	 */
	default?: boolean;

	/**
	 * The NODE_ENV value that will result in this environment being chosen
	 */
	nodeEnv?: string;
}

/**
 * A list of environments available to an Orchestra
 */
export type Environments = {
	[k: string]: EnvironmentConfig;
};

/**
 * A configuration for an Orchestra
 */
export interface OrchestraConfig<E extends Environments> {
	/**
	 * Semantic version
	 */
	releaseNumber: string;

	/**
	 * Human-friendly release name
	 */
	releaseName: string;

	/**
	 * Available environments
	 */
	environments: E;

	scripts?: {
		/**
		 * Callback that runs before any scripts are run
		 */
		prepare?: MaybeValue<E, Script<E>>;
	} & Record<string, MaybeValue<E, Script<E>>>;

	/**
	 * Places in this experience
	 */
	places: [PlaceConfig<E>, ...PlaceConfig<E>[]];
}

/**
 * Create an Orchestra config
 */
export function orchestraConfig<const E extends Environments>(experience: OrchestraConfig<E>) {
	return experience;
}
