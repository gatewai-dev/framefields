import { writeFile } from "node:fs/promises";
import { encodeStereoWav } from "framefields/audio";
import { asset, BEAT, DURATION, FPS } from "./design.js";

const RATE = 48000;

const TAU = Math.PI * 2;
const length = (RATE * DURATION) / FPS;
const stereo = (): [Float32Array, Float32Array] => [
	new Float32Array(length),
	new Float32Array(length),
];
const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const roots = [38, 38, 34, 36, 38, 41, 34, 36];
const notes = [0, 7, 12, 3, 10, 7, 15, 12];

function arrange() {
	const channels = stereo();
	let seed = 62;
	let lastNoise = 0;
	for (let i = 0; i < length; i++) {
		const time = i / RATE;
		const beat = (time * FPS) / BEAT;
		const cell = Math.floor(beat * 4);
		const bar = Math.floor(beat / 4);
		const t = ((beat % 1) * BEAT) / FPS;
		const sixteenth = (((beat * 4) % 1) * BEAT) / (FPS * 4);
		const eighth = (((beat * 2) % 1) * BEAT) / (FPS * 2);
		const root = frequency(roots[bar % roots.length]);
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		const noise = seed / 2147483648 - 1;
		const high = (noise - lastNoise) * 0.5;
		lastNoise = noise;
		const kick =
			Math.sin(TAU * (48 * t + 3.4 * (1 - Math.exp(-53 * t)))) *
			Math.exp(-13 * t);
		const snare =
			(Math.floor(beat) % 2) *
			(0.53 * high + 0.24 * Math.sin(TAU * 184 * t)) *
			Math.exp(-24 * t);
		const hat =
			high *
			Math.exp(-sixteenth * (cell % 4 === 2 ? 68 : 160)) *
			(cell % 2 === 0 ? 0.19 : 0.08);
		const bassPhase = TAU * root * eighth;
		const bass =
			(Math.sin(bassPhase) + 0.16 * Math.sin(bassPhase * 3)) *
			Math.exp(-9 * eighth) *
			Math.min(eighth * 180, 1);
		const arpPhase =
			TAU * root * 4 * 2 ** (notes[Math.floor(beat * 2) % 8] / 12) * eighth;
		const pluck =
			(Math.sin(
				arpPhase + 1.2 * Math.sin(arpPhase * 2) * Math.exp(-20 * eighth),
			) +
				0.18 * Math.sin(arpPhase * 2.003)) *
			Math.exp(-eighth * 18) *
			Math.min(eighth * 250, 1);
		const bed =
			[0, 3, 7, 14].reduce(
				(v, n) => v + Math.sin(TAU * root * 2 * 2 ** (n / 12) * time),
				0,
			) * 0.025;
		const breakLevel =
			time < 1.6
				? 0.12
				: time >= 22.4
					? 0
					: time >= 16 && time < 18.8
						? 0.25
						: 1;
		const drums = (0.53 * kick + snare + hat) * breakLevel;
		const pulse = 1 - 0.6 * Math.exp(-12 * t);
		const tail = Math.max(0, Math.min(1, (24.1 - time) * 3));
		const resolution = time >= 22.4 ? Math.exp(-(time - 22.4) * 1.35) : 0;
		const swell = resolution * Math.min(1, Math.max(0, (time - 22.4) * 13));
		const chord =
			[50, 57, 62, 65].reduce(
				(v, n) => v + Math.sin(TAU * frequency(n) * time),
				0,
			) *
			swell *
			0.09;
		const center =
			(drums + bass * 0.3 * pulse * breakLevel + bed * pulse) * tail + chord;
		const pan = 0.3 * Math.sin((beat * Math.PI) / 4);
		const arpLevel =
			(bar < 4 ? 0.09 : 0.22) *
			tail *
			pulse *
			Math.min(1, Math.max(0, (22.6 - time) * 5));
		channels[0][i] = center + pluck * arpLevel * (1 - pan);
		channels[1][i] = center + pluck * arpLevel * (1 + pan);
	}
	return channels;
}

export async function writeSoundtrack() {
	const music = arrange();
	let peak = 0.001;
	for (const channel of music)
		for (const sample of channel) peak = Math.max(peak, Math.abs(sample));
	for (const channel of music)
		for (let i = 0; i < length; i++)
			channel[i] *= (0.86 / peak) * Math.min(1, (length - 1 - i) / 2400);
	await writeFile(
		asset("music.wav"),
		encodeStereoWav(music, { sampleRate: RATE }),
	);
}
