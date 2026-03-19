import { execSync } from "child_process";
import { Environments, Value } from "src/orchestra";

export function semverString<E extends Environments>(
	/**
	 * The base semver string (e.g `1.0.0`)
	 */
	baseSemver: string,
	/**
	 * A list of environments in which to include the short hash of the
	 * currently checked out commit in the semver string
	 */
	commitHashEnvironments?: (keyof E)[],
	/**
	 * A list of environments in which to include the name of the
	 * local user in the semver string
	 */
	userEnvironments?: (keyof E)[],
): Value<E, string> {
	return (orchestra) => {
		let shortCommitHash, localUsername;
		try {
			localUsername = execSync("whoami", {
				stdio: "pipe",
			})
				.toString()
				.trim();
			shortCommitHash = execSync("git rev-parse --short HEAD", {
				stdio: "pipe",
			})
				.toString()
				.trim();
		} catch {}
		let semver = baseSemver;

		if (localUsername && userEnvironments?.includes(orchestra.environment)) {
			semver += `-${localUsername}`;
		}
		if (shortCommitHash && commitHashEnvironments?.includes(orchestra.environment)) {
			semver += `+${shortCommitHash}`;
		}

		return semver;
	};
}
