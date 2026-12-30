/**
 * Films a journey through Epika: node tools/videos/record.mjs visiteur [participant organisateur admin]
 *
 * Needs the demo API, then Epika in production against it (see README.md), and FFMPEG, the path of an ffmpeg with
 * libx264. Writes videos/<journey>.mp4 (H.264, no sound), its poster <journey>.jpg, and tools/out/<journey>.json, the
 * sentences with their moment: the text version of the page is made from them.
 *
 * The browser sends its frames as they change (DevTools « screencast »); ffmpeg puts them on their moment. Each sentence
 * is drawn in a band UNDER the page: it never hides a button. A headless browser shows no pointer: one is drawn in the
 * page, in a « popover », the only thing that stays above a modal window.
 */
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { PICTURES } from "./demo-data.mjs";

const BASE_URL = process.env.EPIKA_URL ?? "http://localhost:3100";
const FFMPEG = process.env.FFMPEG ?? "ffmpeg";
const WIDTH = 1280;
const HEIGHT = 720;
const BAND = 88;
const FPS = 25;

/** The pointer, and a ring on each click. Runs in every page before its own scripts. */
function drawPointer() {
    const start = () => {
        const host = document.createElement("div");
        host.popover = "manual";
        host.setAttribute("aria-hidden", "true");
        host.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:none;overflow:hidden;pointer-events:none";
        host.attachShadow({ mode: "open" }).innerHTML = `<style>
            i{position:absolute;left:0;top:0;width:24px;height:24px;will-change:transform}
            b{position:absolute;width:44px;height:44px;margin:-22px;border-radius:50%;border:4px solid #e76f51;animation:r .5s ease-out forwards}
            @keyframes r{from{transform:scale(.3);opacity:1}to{transform:scale(1.2);opacity:0}}</style>
            <i><svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 1v19l5-4.6 3.2 7.1 3.4-1.5-3.2-7H19z" fill="#111" stroke="#fff" stroke-width="1.6"/></svg></i>`;
        document.documentElement.append(host);
        const arrow = host.shadowRoot.querySelector("i");
        const place = (x, y) => (arrow.style.transform = `translate(${x - 4}px, ${y - 1}px)`);
        const [x, y] = JSON.parse(sessionStorage.getItem("demo-pointer") ?? "[640,400]");
        place(x, y);
        host.showPopover();
        addEventListener("mousemove", (event) => {
            place(event.clientX, event.clientY);
            sessionStorage.setItem("demo-pointer", JSON.stringify([event.clientX, event.clientY]));
        }, true);
        addEventListener("mousedown", (event) => {
            const ring = document.createElement("b");
            ring.style.left = `${event.clientX}px`;
            ring.style.top = `${event.clientY}px`;
            host.shadowRoot.append(ring);
            setTimeout(() => ring.remove(), 600);
        }, true);
        // A window just opened comes above: shown again, the pointer is the last on top.
        const show = HTMLDialogElement.prototype.showModal;
        HTMLDialogElement.prototype.showModal = function () {
            show.call(this);
            host.hidePopover();
            host.showPopover();
        };
    };
    addEventListener("load", () => setTimeout(start, 50));
}

/** What a journey does, at the pace of a person. */
function handsOn(page, sentences, clock) {
    let from = [640, 400];
    const pause = (seconds) => page.waitForTimeout(seconds * 1000);
    const settle = async (locator, above) => {
        await locator.waitFor();
        const move = await locator.evaluate((element, margin) => {
            const box = element.getBoundingClientRect();
            if (margin === null && box.top > 110 && box.bottom < innerHeight - 90) {
                return false;
            }
            // In a window, or in the column of the filters, which scrolls on its own: that part scrolls, not the page.
            let holder = element.parentElement;
            while (holder !== null && !(/auto|scroll/.test(getComputedStyle(holder).overflowY) && holder.scrollHeight > holder.clientHeight)) {
                holder = holder.parentElement;
            }
            if (holder !== null && holder !== document.documentElement && holder !== document.body) {
                holder.scrollBy({ top: box.top - holder.getBoundingClientRect().top - holder.clientHeight / 2, behavior: "smooth" });
                // The column itself may go past the bottom of the screen: the page follows.
                const outside = holder.getBoundingClientRect();
                if (outside.bottom > innerHeight) {
                    scrollBy({ top: outside.top - 24, behavior: "smooth" });
                }
            } else {
                scrollTo({ top: scrollY + box.top - (margin ?? innerHeight / 2 - box.height / 2), behavior: "smooth" });
            }

            return true;
        }, above);
        if (move) {
            await pause(0.9);
        }
    };
    const pointAt = async (locator) => {
        await settle(locator, null);
        const box = await locator.boundingBox();
        const to = [box.x + Math.min(box.width / 2, 160), box.y + box.height / 2];
        const steps = Math.max(8, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 28));
        for (let step = 1; step <= steps; step++) {
            const eased = 0.5 - Math.cos((Math.PI * step) / steps) / 2;
            await page.mouse.move(from[0] + (to[0] - from[0]) * eased, from[1] + (to[1] - from[1]) * eased);
            await page.waitForTimeout(16);
        }
        from = to;
    };

    return {
        page,
        pause,
        pointAt,
        /** A new sentence in the band; the action that follows starts once its beginning can be read. */
        async say(text, seconds = 1.6) {
            sentences.push({ at: clock(), text });
            console.log(`  ${text}`);
            await pause(seconds);
        },
        async click(locator) {
            await pointAt(locator);
            await pause(0.25);
            await page.mouse.down();
            await page.mouse.up();
            await pause(0.5);
        },
        async type(locator, text, delay = 45) {
            await pointAt(locator);
            await page.mouse.down();
            await page.mouse.up();
            await locator.fill("");
            await locator.pressSequentially(text, { delay });
            await pause(0.4);
        },
        /** Scrolls until the element is this far under the top of the screen. */
        async show(locator, above = 110) {
            await settle(locator, above);
            await pause(0.5);
        },
    };
}

async function bandOf(browser, text, file) {
    const page = await browser.newPage({ viewport: { width: WIDTH, height: BAND } });
    await page.setContent(`<body style="margin:0;height:${BAND}px;display:flex;align-items:center;justify-content:center;background:#0b0a3d;color:#fff;font:600 24px/1.3 'Segoe UI',system-ui,sans-serif;text-align:center"><p style="margin:0;padding:0 40px;max-width:1150px;text-wrap:balance"></p></body>`);
    await page.locator("p").evaluate((element, words) => (element.textContent = words), text);
    await page.screenshot({ path: file });
    await page.close();
}

const listOf = (parts) => `${parts.map(({ file, seconds }) => `file '${file.replaceAll("\\", "/")}'\nduration ${seconds.toFixed(3)}`).join("\n")}\nfile '${parts.at(-1).file.replaceAll("\\", "/")}'\n`;

function ffmpeg(...options) {
    const { status, stderr, error } = spawnSync(FFMPEG, ["-nostdin", "-y", "-v", "error", ...options], { encoding: "utf8" });
    if (status !== 0) {
        throw error ?? new Error(stderr);
    }
}

async function film(browser, name) {
    const { journey } = await import(`./journeys/${name}.mjs`);
    const folder = await mkdtemp(join(tmpdir(), `epika-${name}-`));
    const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT }, baseURL: BASE_URL, locale: "fr-FR", timezoneId: "Europe/Paris", colorScheme: "light" });
    const refused = { status: 401, contentType: "application/problem+json", body: '{"status":401}' };
    // Nothing leaves for the Internet: the drawings answer for the photos, and the map stays empty.
    await context.route(/^https:\/\//, (route) => route.abort());
    await context.route("https://media.epika.test/**", (route) => route.fulfill({ contentType: "image/svg+xml", body: PICTURES[new URL(route.request().url()).pathname.split("/").pop()] }));
    await context.route("**/api/me", (route) => route.fulfill(refused));
    await context.route("**/api/token/refresh", (route) => route.fulfill(refused));
    await context.addInitScript(drawPointer);
    const page = await context.newPage();
    page.setDefaultTimeout(8000);

    try {
        await journey.open(page);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(800);

        const frames = [];
        const writing = [];
        const client = await context.newCDPSession(page);
        client.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
            const file = join(folder, `${String(frames.length).padStart(5, "0")}.jpg`);
            frames.push({ file, at: metadata.timestamp });
            writing.push(writeFile(file, Buffer.from(data, "base64")));
            client.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
        });
        await client.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: WIDTH, maxHeight: HEIGHT });
        const began = Date.now() / 1000;
        const sentences = [];
        await journey.play(handsOn(page, sentences, () => Date.now() / 1000 - began));
        const length = Date.now() / 1000 - began;
        await client.send("Page.stopScreencast");
        await Promise.all(writing);

        const images = frames.map(({ file, at }, index) => ({ file, seconds: Math.max(0.001, (frames[index + 1]?.at ?? began + length) - (index === 0 ? began : at)) }));
        const bands = [];
        for (const [index, { at, text }] of sentences.entries()) {
            const file = join(folder, `band-${index}.png`);
            await bandOf(browser, text, file);
            bands.push({ file, seconds: (sentences[index + 1]?.at ?? length) - (index === 0 ? 0 : at) });
        }
        await writeFile(join(folder, "page.txt"), listOf(images));
        await writeFile(join(folder, "band.txt"), listOf(bands));

        const out = new URL("../../videos/", import.meta.url);
        await mkdir(out, { recursive: true });
        await mkdir(new URL("../out/", import.meta.url), { recursive: true });
        const video = fileURLToPath(new URL(`${name}.mp4`, out));
        ffmpeg(
            "-f", "concat", "-safe", "0", "-i", join(folder, "page.txt"), "-f", "concat", "-safe", "0", "-i", join(folder, "band.txt"),
            "-filter_complex", `[0]fps=${FPS},scale=${WIDTH}:${HEIGHT},setsar=1[p];[1]fps=${FPS},setsar=1[b];[p][b]vstack=shortest=1,format=yuv420p`,
            "-t", length.toFixed(2), "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-movflags", "+faststart", video,
        );
        ffmpeg("-ss", String(journey.poster ?? 1), "-i", video, "-frames:v", "1", "-q:v", "4", fileURLToPath(new URL(`${name}.jpg`, out)));
        await writeFile(new URL(`../out/${name}.json`, import.meta.url), JSON.stringify({ length, sentences }, null, 2));
        console.log(`${name}: ${length.toFixed(0)} s, ${frames.length} frames`);
    } catch (error) {
        await page.screenshot({ path: fileURLToPath(new URL(`../out/${name}-error.png`, import.meta.url)) }).catch(() => {});
        throw error;
    } finally {
        await context.close();
        await rm(folder, { recursive: true, force: true });
    }
}

const names = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chromium", args: ["--lang=fr-FR"] });
try {
    for (const name of names) {
        await film(browser, name);
    }
} finally {
    await browser.close();
}
