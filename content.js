(() => {
    const STATE_KEY = '__ytdlpSegmentExtractorState__';
    const BTN_ID = 'ytdlp-segment-extractor-btn';
    const HOST_ID = 'ytdlp-segment-extractor-host';

    if (window[STATE_KEY]?.initialized) return;
    window[STATE_KEY] = { initialized: true };

    const QUALITY_TO_HEIGHT = {
        highres: 4320,
        hd2160: 2160,
        hd1440: 1440,
        hd1080: 1080,
        hd720: 720,
        large: 480,
        medium: 360,
        small: 240,
        tiny: 144
    };

    const ICON_SVG = `
  <svg
    viewBox="0 0 36 36"
    width="24"
    height="24"
    aria-hidden="true"
    focusable="false"
    style="display:block; pointer-events:none; flex:none; transform: translateY(1px);"
  >
    <path
      fill="currentColor"
      d="M28 3.75h-24c-1.808 0.060-3.251 1.54-3.251 3.357 0 0.033 0 0.066 0.001 0.098l-0-0.005v17.601c-0.001 0.028-0.001 0.060-0.001 0.093 0 1.817 1.443 3.297 3.246 3.356l0.005 0h24c1.808-0.059 3.251-1.538 3.251-3.355 0-0.033-0-0.066-0.001-0.099l0 0.005v-17.601c0.001-0.028 0.001-0.061 0.001-0.094 0-1.817-1.443-3.297-3.246-3.356l-0.005-0zM28.75 7.2v2.55h-2.123l-2.307-3.5h3.68c0.429 0.064 0.754 0.43 0.754 0.871 0 0.028-0.001 0.055-0.004 0.082l0-0.003zM18.67 9.75l-2.334-3.5h4.992l2.307 3.5zM10.669 9.75l-2.333-3.5h4.995l2.333 3.5zM4 6.25h1.331l2.333 3.5h-4.414v-2.55c-0.002-0.024-0.004-0.051-0.004-0.079 0-0.441 0.325-0.807 0.749-0.871l0.005-0.001zM28 25.75h-24c-0.429-0.064-0.753-0.43-0.753-0.871 0-0.028 0.001-0.055 0.004-0.082l-0 0.003v-12.551h25.5v12.551c0.002 0.023 0.003 0.051 0.003 0.078 0 0.441-0.325 0.807-0.749 0.87l-0.005 0.001z"
    />
  </svg>
`;

    function getVideo() {
        return document.querySelector('video.html5-main-video, video');
    }

    function getCanonicalVideoUrl() {
        const urlParams = new URLSearchParams(window.location.search);
        const v = urlParams.get('v');
        if (v) return `https://www.youtube.com/watch?v=${v}`;
        return window.location.href.split('#')[0];
    }

    function getSelectedHeight() {
        const video = getVideo();
        if (video && video.videoHeight) {
            const heights = [4320, 2160, 1440, 1080, 720, 480, 360, 240, 144];
            return heights.find(h => video.videoHeight >= h - 10) || video.videoHeight;
        }

        const player = document.getElementById('movie_player');
        if (player && typeof player.getPlaybackQuality === 'function') {
            const quality = player.getPlaybackQuality();
            if (QUALITY_TO_HEIGHT[quality]) return QUALITY_TO_HEIGHT[quality];
        }

        return 1080;
    }

    function shellQuote(value) {
        return `'${String(value).replace(/'/g, `'\"'\"'`)}'`;
    }

    function formatTime(seconds) {
        const total = Math.max(0, Math.round(Number(seconds) || 0));
        const h = Math.floor(total / 3600);
        const m = Math.floor((total % 3600) / 60);
        const s = total % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function parseTime(text) {
        const raw = String(text || '').trim();
        if (!raw) return null;
        if (/^\d+(\.\d+)?$/.test(raw)) {
            const n = Number(raw);
            return Number.isFinite(n) && n >= 0 ? n : null;
        }
        const parts = raw.split(':').map((p) => p.trim());
        if (parts.length < 2 || parts.length > 3) return null;
        const normalized = parts.length === 3 ? parts : ['0', parts[0], parts[1]];
        const [hStr, mStr, sStr] = normalized;
        if (!/^\d+$/.test(hStr) || !/^\d+$/.test(mStr) || !/^\d+(\.\d+)?$/.test(sStr)) return null;
        const h = Number(hStr);
        const m = Number(mStr);
        const s = Number(sStr);
        if (![h, m, s].every(Number.isFinite) || m > 59 || s < 0) return null;
        return h * 3600 + m * 60 + s;
    }

    function buildCommand(startText, endText) {
        const url = getCanonicalVideoUrl();
        const height = getSelectedHeight();
        const formatExpr = `bv*[ext=mp4][height<=${height}]+ba[ext=m4a]/b[ext=mp4]/b`;
        const section = `*${startText}-${endText}`;

        return [
            'yt-dlp',
            '--no-playlist',
            `--download-sections ${shellQuote(section)}`,
            '--merge-output-format mp4',
            '--add-metadata',
            '--embed-metadata',
            '--embed-chapters',
            '--embed-thumbnail',
            '--embed-subs',
            `-f ${shellQuote(formatExpr)}`,
            shellQuote(url)
        ].join(' ');
    }

    function ensureButton() {
        const rightControls = document.querySelector('.ytp-right-controls');
        if (!rightControls) return null;

        let btn = document.getElementById(BTN_ID);
        if (!btn) {
            btn = document.createElement('button');
            btn.id = BTN_ID;
            btn.className = 'ytp-button';
            btn.type = 'button';
            btn.title = 'Segment Extractor';

            btn.style.display = 'inline-flex';
            btn.style.alignItems = 'center';
            btn.style.justifyContent = 'center';
            btn.style.padding = '0';
            btn.style.margin = '0';
            btn.style.border = '0';
            btn.style.lineHeight = '0';
            btn.style.fontSize = '0';
            btn.style.boxSizing = 'border-box';

            btn.innerHTML = ICON_SVG;
        }

        if (rightControls.firstChild !== btn) {
            rightControls.prepend(btn);
        }

        return btn;
    }

    function ensureHost() {
        const player = document.getElementById('movie_player');
        if (!player) return null;

        let host = document.getElementById(HOST_ID);
        if (!host) {
            host = document.createElement('div');
            host.id = HOST_ID;
            host.style.position = 'absolute';
            host.style.inset = '0';
            host.style.zIndex = '9999';
            host.style.pointerEvents = 'none';
            player.appendChild(host);
        } else if (host.parentElement !== player) {
            player.appendChild(host);
        }

        if (!host.shadowRoot) {
            const shadow = host.attachShadow({ mode: 'open' });
            shadow.innerHTML = `
        <style>
          :host { position: absolute; inset: 0; pointer-events: none; font-family: "YouTube Noto", Roboto, Arial, sans-serif; }
          .panel { position: absolute; right: 12px; bottom: 56px; width: 360px; max-width: calc(100vw - 24px); box-sizing: border-box; padding: 8px; border-radius: 12px; background: rgba(0, 0, 0, .8); color: #fff; box-shadow: 0 8px 24px rgba(0, 0, 0, .35); border: 1px solid rgba(255, 255, 255, .08); backdrop-filter: blur(5px) saturate(120%); -webkit-backdrop-filter: blur(12px) saturate(120%); opacity: 0; transform: translateY(8px) scale(.985); transition: opacity .25s cubic-bezier(0, 0, .2, 1), transform .25s cubic-bezier(0, 0, .2, 1); pointer-events: none; }
          .panel.open { opacity: 1; transform: translateY(0) scale(1); pointer-events: auto; }
          .header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
          .title { font-size: 13px; line-height: 18px; font-weight: 500; letter-spacing: .1px; color: rgba(255, 255, 255, .92); }
          .close { width: 28px; height: 28px; border: 0; border-radius: 14px; background: transparent; color: rgba(255, 255, 255, .85); cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0; font-size: 16px; line-height: 1; }
          .close:hover { background: rgba(255, 255, 255, .10); }
          .row { display: grid; grid-template-columns: auto auto 1fr; gap: 8px; align-items: center; margin-top: 8px; }
          .label { font-size: 12px; line-height: 16px; color: rgba(255, 255, 255, .72); min-width: 20px; }
          .set-btn { height: 36px; padding: 0 14px; border-radius: 18px; border: 0; background: rgba(255, 255, 255, .14); color: #fff; font-size: 13px; font-weight: 500; line-height: 36px; cursor: pointer; white-space: nowrap; }
          .set-btn:hover { background: rgba(255, 255, 255, .20); }
          .time-input { width: 100%; box-sizing: border-box; height: 36px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, .12); background: rgba(255, 255, 255, .06); color: #fff; padding: 0 12px; outline: none; font-size: 14px; line-height: 36px; letter-spacing: .1px; }
          .time-input::placeholder { color: rgba(255, 255, 255, .42); }
          .time-input:focus { border-color: rgba(255, 255, 255, .30); background: rgba(255, 255, 255, .09); }
          .footer { margin-top: 8px; display: flex; flex-direction: column; gap: 6px; }
          .copy-btn { height: 36px; padding: 0 16px; border-radius: 18px; border: 0; font-size: 14px; line-height: 36px; font-weight: 500; transition: background .15s ease, color .15s ease, opacity .15s ease; }
          .copy-btn:disabled { background: rgba(255, 255, 255, .10); color: rgba(255, 255, 255, .45); cursor: not-allowed; }
          .copy-btn:not(:disabled) { background: #fff; color: #111; cursor: pointer; }
          .copy-btn:not(:disabled):hover { background: #f1f1f1; }
          .status { min-height: 16px; font-size: 12px; line-height: 16px; color: rgba(255, 255, 255, .68); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
          .status.error { color: #ff8a80; }
          .status.ok { color: rgba(255, 255, 255, .78); }
        </style>

        <div class="panel" role="dialog" aria-label="Segment Extractor">
          <div class="header">
            <div class="title">Segment Extractor</div>
            <button class="close" type="button" aria-label="Close">✕</button>
          </div>
          <div class="row">
            <div class="label">Start</div>
            <button class="set-btn" type="button">Set</button>
            <input class="time-input" type="text" inputmode="text" placeholder="00:00:00" spellcheck="false" autocomplete="off">
          </div>
          <div class="row">
            <div class="label">End</div>
            <button class="set-btn" type="button">Set</button>
            <input class="time-input" type="text" inputmode="text" placeholder="00:00:00" spellcheck="false" autocomplete="off">
          </div>
          <div class="footer">
            <button class="copy-btn" type="button" disabled>Copy command</button>
            <div class="status"></div>
          </div>
        </div>
      `;

            const panel = shadow.querySelector('.panel');
            const copyBtn = shadow.querySelector('.copy-btn');
            const startInput = shadow.querySelectorAll('.time-input')[0];
            const endInput = shadow.querySelectorAll('.time-input')[1];

            const api = {
                open: false,
                setOpen(next) {
                    api.open = !!next;
                    panel.classList.toggle('open', api.open);
                },
                setStatus(message, type = '') {
                    const statusEl = shadow.querySelector('.status');
                    statusEl.textContent = message || '';
                    statusEl.className = `status ${type}`.trim();
                },
                refresh() {
                    const start = parseTime(startInput.value);
                    const end = parseTime(endInput.value);
                    const video = getVideo();
                    const duration = video?.duration || null;

                    let error = '';
                    if (!startInput.value.trim() || !endInput.value.trim()) error = 'Set both start and end.';
                    else if (start == null || end == null) error = 'Use hh:mm:ss, mm:ss, or seconds.';
                    else if (start < 0 || end < 0) error = 'Times must be positive.';
                    else if (duration != null && (start > duration || end > duration)) error = 'Time is beyond the video duration.';
                    else if (start >= end) error = 'End must be after start.';

                    copyBtn.disabled = !!error;
                    if (error) api.setStatus(error, 'error');
                    else api.setStatus(`Ready • ${formatTime(start)} → ${formatTime(end)}`, 'ok');
                }
            };

            shadow.querySelectorAll('.set-btn')[0].addEventListener('click', () => {
                const video = getVideo();
                if (video) {
                    startInput.value = formatTime(Math.max(0, Math.round(video.currentTime || 0)));
                    api.refresh();
                }
            });

            shadow.querySelectorAll('.set-btn')[1].addEventListener('click', () => {
                const video = getVideo();
                if (video) {
                    endInput.value = formatTime(Math.max(0, Math.round(video.currentTime || 0)));
                    api.refresh();
                }
            });

            [startInput, endInput].forEach((input) => {
                input.addEventListener('input', () => api.refresh());
                input.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); api.refresh(); });
            });

            copyBtn.addEventListener('click', async () => {
                if (copyBtn.disabled) return;
                const start = parseTime(startInput.value);
                const end = parseTime(endInput.value);
                if (start == null || end == null) return;

                const command = buildCommand(formatTime(start), formatTime(end));

                try {
                    await navigator.clipboard.writeText(command);
                    const original = copyBtn.textContent;
                    copyBtn.textContent = 'Copied';
                    api.setStatus('Command copied to clipboard.', 'ok');
                    setTimeout(() => { copyBtn.textContent = original; api.refresh(); }, 1200);
                } catch {
                    api.setStatus('Clipboard copy failed.', 'error');
                }
            });

            shadow.querySelector('.close').addEventListener('click', () => api.setOpen(false));

            document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && api.open) api.setOpen(false); }, true);

            document.addEventListener('pointerdown', (e) => {
                if (!api.open) return;
                const path = e.composedPath?.() || [];
                const triggerBtn = document.getElementById(BTN_ID);
                if (path.includes(panel) || path.includes(triggerBtn)) return;
                api.setOpen(false);
            }, true);

            host.__ytdlpApi = api;
            api.refresh();
        }
        return host;
    }

    function mount() {
        const btn = ensureButton();
        const host = ensureHost();

        if (btn && host && !btn.__ytdlpBound) {
            btn.__ytdlpBound = true;
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const api = host.__ytdlpApi;
                if (api) {
                    api.setOpen(!api.open);
                    api.refresh();
                }
            });
        }
    }

    document.addEventListener('yt-navigate-finish', mount, true);
    document.addEventListener('yt-page-data-updated', mount, true);

    setInterval(mount, 1000);
    mount();

})();
