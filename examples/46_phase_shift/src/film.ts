import { Composition, Layer } from "framefields";
import {
	A,
	asset,
	CUT,
	DURATION,
	FPS,
	H,
	registerFonts,
	title,
	W,
} from "./design.js";
import { instrument, reeds, relay, stack, tunnel, wheel } from "./fields.js";
import { dispersion, lightTrace } from "./optics.js";
import { soundEffects } from "./sound.js";

export async function buildFilm() {
	await registerFonts();
	const film = new Composition({
		width: W,
		height: H,
		fps: FPS,
		durationFrames: DURATION,
		backgroundColor: "#030306",
	});
	film.add(lightTrace(0, CUT.relay + 12, false));
	film.add(
		title("Set light in motion.", 0, CUT.relay, 82).animate(
			A.create()
				.typewriter(0, 12, "none")
				.keys("opacity", [
					[0, 1],
					[26, 1],
					[37, 0, "power2.in"],
				]),
		),
	);
	film.add(instrument(relay, CUT.relay, CUT.tunnel));
	film.add(instrument(tunnel, CUT.tunnel, CUT.reeds, true));
	film.add(instrument(reeds, CUT.reeds, CUT.stack));
	film.add(instrument(stack, CUT.stack, CUT.optics, true));
	film.add(dispersion());
	film.add(instrument(wheel, CUT.wheel, CUT.title));
	film.add(lightTrace(CUT.title, DURATION - CUT.title, true));
	film.add(
		title(
			"framefields × GPT-6.2 Astra",
			CUT.title,
			DURATION - CUT.title,
			91,
		).animate(
			A.create()
				.keys("opacity", [
					[0, 0],
					[6, 0],
					[16, 1, "power2.out"],
				])
				.keys("scale", [
					[0, 0.95],
					[22, 1, "expo.out"],
				]),
		),
	);
	film.add(
		Layer.audio(asset("music.wav"), {
			id: "music",
			durationFrames: DURATION,
			volume: 0.77,
		}),
	);
	for (const layer of soundEffects()) film.add(layer);
	return film;
}
