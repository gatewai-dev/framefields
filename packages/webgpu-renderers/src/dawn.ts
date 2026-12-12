/** The Dawn backend `FRAMEFIELDS_DAWN_BACKEND` asks for; undefined = Dawn's default for the platform. */
export function requestedDawnBackend(): string | undefined {
	return (
		process.env.FRAMEFIELDS_DAWN_BACKEND?.trim().toLowerCase() || undefined
	);
}

/** Flags for `create()` of the `webgpu` package. Dawn rejects a backend it does not know and lists the ones it does. */
export function dawnFlags(): string[] {
	const backend = requestedDawnBackend();
	return backend ? [`backend=${backend}`] : [];
}
