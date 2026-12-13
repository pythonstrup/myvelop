// 큐 하나가 알림톡과 문자를 서로 다른 계정으로 보내다 알림톡 계정에서 429를 받았을 때, 멈추는 범위를 위아래로 견준 그림.
// 위: 큐 전체 멈춤. limiter 하나가 두 계정을 함께 맡고, Retry-After만큼 두 계정으로 가는 발송이 모두 멈춘다.
// 아래: 계정별 멈춤. 계정마다 limiter가 따로 있어 알림톡 계정으로 가는 발송만 멈추고, 문자는 계속 나간다.
// 정적 SVG — client 디렉티브 없이 SSR로만 렌더링한다.
const LABELS = {
	ko: {
		title: "알림톡 계정에서 429가 왔을 때",
		panels: ["큐 전체 멈춤", "계정별 멈춤"],
		captions: ["문자 계정은 한도에 여유가 있는데도 함께 기다린다", "알림톡 계정만 멈추고 문자는 계속 나간다"],
		queue: "큐",
		worker: "워커",
		api: "외부 API",
		jobs: ["알림톡", "문자"],
		limiter: "limiter",
		accounts: ["알림톡 계정", "문자 계정"],
		status: ["429", "한도 여유"],
		pause: ["멈춤", "Retry-After만큼"],
		sending: "계속 보낸다",
		aria: "큐 하나가 알림톡과 문자를 서로 다른 계정으로 보내다 알림톡 계정에서 429를 받았을 때, 멈추는 범위에 따라 발송이 어떻게 달라지는지 위아래로 비교한 그림. 위의 큐 전체 멈춤에서는 limiter 하나가 두 계정을 함께 맡고, Retry-After만큼 두 계정으로 가는 발송이 모두 멈춘다. 문자 계정은 한도에 여유가 있는데도 함께 기다린다. 아래의 계정별 멈춤에서는 계정마다 limiter가 따로 있어서 알림톡 계정으로 가는 발송만 Retry-After만큼 멈추고, 문자는 문자 계정으로 계속 나간다.",
	},
	en: {
		title: "When the AlimTalk account returns a 429",
		panels: ["Pause the whole queue", "Pause per account"],
		captions: ["text messages wait too, though their limit is fine", "only the AlimTalk account pauses; text messages keep going"],
		queue: "queue",
		worker: "worker",
		api: "external API",
		jobs: ["AlimTalk", "text"],
		limiter: "limiter",
		accounts: ["AlimTalk account", "text message account"],
		status: ["429", "limit is fine"],
		pause: ["paused", "for Retry-After"],
		sending: "still sending",
		aria: "How far the pause reaches when one queue sends AlimTalk messages and text messages through different accounts and the AlimTalk account returns a 429. Top, pausing the whole queue: one limiter covers both accounts, and sends to both accounts stop for Retry-After. The text message account has room under its limit, yet its messages wait too. Bottom, pausing per account: each account has its own limiter, so only sends to the AlimTalk account stop for Retry-After, and text messages keep going out to their own account.",
	},
} as const;
type Lang = keyof typeof LABELS;

const W = 460;
const TOP = 32;
const PANEL_H = 152;
const GAP = 10;
const H = TOP + PANEL_H * 2 + GAP + 4;

// 열 위치: 큐 → 워커(limiter) → 멈춤 자리 → 외부 API 계정.
const Q_X = 16;
const Q_W = 102;
const WK_X = 140;
const WK_W = 66;
const PILL_X = WK_X + 8;
const PILL_W = WK_W - 16;
const PAUSE_X = 214;
const PAUSE_W = 92;
const ACC_X = 318;
const ACC_W = 130;
const ROW_H = 30;

// 패널 안에서 상자와 두 줄(알림톡, 문자)의 세로 위치.
const boxTop = (p: number) => p + 30;
const boxH = 94;
const rows = (p: number) => [p + 66, p + 102] as const;

export default function AccountPauseDiagram({ lang = "ko" }: { lang?: Lang }) {
	const T = LABELS[lang];
	const paused = { stroke: "rgb(var(--gray))", strokeOpacity: 0.55, strokeWidth: 1.4, strokeDasharray: "4 3", markerEnd: "url(#ap-arrow)" } as const;
	const flowing = { stroke: "var(--accent)", strokeWidth: 1.7, markerEnd: "url(#ap-arrow-accent)" } as const;
	const header = { fontSize: 11, fontWeight: 600, fill: "var(--muted-foreground)", textAnchor: "middle" } as const;

	function PauseBox({ y, h }: { y: number; h: number }) {
		const mid = y + h / 2;
		return (
			<g>
				<rect x={PAUSE_X} y={y} width={PAUSE_W} height={h} rx="5" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.55" strokeDasharray="4 3" />
				<text x={PAUSE_X + PAUSE_W / 2} y={mid - 2} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--muted-foreground)">
					{T.pause[0]}
				</text>
				<text x={PAUSE_X + PAUSE_W / 2} y={mid + 11} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
					{T.pause[1]}
				</text>
			</g>
		);
	}

	return (
		<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={T.aria} style={{ display: "block", maxWidth: W, margin: "1.75rem auto" }}>
			<defs>
				<marker id="ap-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
				<marker id="ap-arrow-accent" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="var(--accent)" />
				</marker>
			</defs>
			<text x="8" y="20" fontSize="14.5" fontWeight="700" fill="var(--foreground)">
				{T.title}
			</text>

			{T.panels.map((name, i) => {
				const p = TOP + i * (PANEL_H + GAP);
				const r = rows(p);
				const perAccount = i === 1;
				const top = boxTop(p);
				return (
					<g key={name}>
						<rect x="4" y={p} width={W - 8} height={PANEL_H} rx="10" fill="var(--secondary)" stroke="rgb(var(--gray))" strokeOpacity="0.25" />
						<text x="14" y={p + 21} fontSize="12.5" fontWeight="700" fill="var(--foreground)">
							{name}
						</text>

						{/* 큐: 알림톡 작업과 문자 작업이 함께 들어 있다 */}
						<rect x={Q_X} y={top} width={Q_W} height={boxH} rx="7" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.6" strokeWidth="1.1" />
						<text x={Q_X + Q_W / 2} y={top + 15} {...header}>
							{T.queue}
						</text>
						{r.map((cy, j) => (
							<g key={j}>
								<text x={Q_X + 8} y={cy + 4} fontSize="11.5" fontWeight="600" fill="var(--foreground)">
									{T.jobs[j]}
								</text>
								{[0, 1, 2].map((k) => (
									<rect key={k} x={Q_X + 64 + k * 12} y={cy - 8} width="9" height="16" rx="2" fill="rgb(var(--gray))" fillOpacity="0.25" stroke="rgb(var(--gray))" strokeOpacity="0.6" />
								))}
								<line x1={Q_X + Q_W} y1={cy} x2={WK_X - 3} y2={cy} stroke="rgb(var(--gray))" strokeWidth="1.4" markerEnd="url(#ap-arrow)" />
							</g>
						))}

						{/* 워커: 위는 limiter 하나, 아래는 계정마다 limiter */}
						<rect x={WK_X} y={top} width={WK_W} height={boxH} rx="7" fill="var(--background)" stroke="rgb(var(--gray))" strokeOpacity="0.6" strokeWidth="1.1" />
						<text x={WK_X + WK_W / 2} y={top + 15} {...header}>
							{T.worker}
						</text>
						{perAccount ? (
							r.map((cy) => (
								<g key={cy}>
									<rect x={PILL_X} y={cy - 13} width={PILL_W} height="26" rx="6" fill="var(--background)" stroke="var(--accent)" strokeOpacity="0.85" strokeWidth="1.5" />
									<text x={PILL_X + PILL_W / 2} y={cy + 4} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--accent)">
										{T.limiter}
									</text>
								</g>
							))
						) : (
							<g>
								<rect x={PILL_X} y={r[0] - 15} width={PILL_W} height={r[1] - r[0] + 30} rx="6" fill="var(--background)" stroke="var(--accent)" strokeOpacity="0.85" strokeWidth="1.5" />
								<text x={PILL_X + PILL_W / 2} y={(r[0] + r[1]) / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--accent)">
									{T.limiter}
								</text>
							</g>
						)}

						{/* 워커에서 계정으로: 멈춘 길은 점선, 나가는 길은 강조색 */}
						<line {...paused} x1={WK_X + WK_W} y1={r[0]} x2={ACC_X - 3} y2={r[0]} />
						{perAccount ? (
							<g>
								<line {...flowing} x1={WK_X + WK_W} y1={r[1]} x2={ACC_X - 3} y2={r[1]} />
								<text x={PAUSE_X + PAUSE_W / 2} y={r[1] - 6} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--accent)">
									{T.sending}
								</text>
								<PauseBox y={r[0] - ROW_H / 2} h={ROW_H} />
							</g>
						) : (
							<g>
								<line {...paused} x1={WK_X + WK_W} y1={r[1]} x2={ACC_X - 3} y2={r[1]} />
								<PauseBox y={r[0] - ROW_H / 2} h={r[1] - r[0] + ROW_H} />
							</g>
						)}

						{/* 외부 API 계정 */}
						<text x={ACC_X + ACC_W / 2} y={top + 15} {...header}>
							{T.api}
						</text>
						{r.map((cy, j) => (
							<g key={j}>
								<rect
									x={ACC_X}
									y={cy - ROW_H / 2}
									width={ACC_W}
									height={ROW_H}
									rx="7"
									fill={j === 0 ? "var(--destructive)" : "var(--background)"}
									fillOpacity={j === 0 ? 0.12 : 1}
									stroke={j === 0 ? "var(--destructive)" : "rgb(var(--gray))"}
									strokeOpacity="0.6"
									strokeWidth="1.1"
								/>
								<text x={ACC_X + ACC_W / 2} y={cy - 2} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--foreground)">
									{T.accounts[j]}
								</text>
								<text x={ACC_X + ACC_W / 2} y={cy + 11} textAnchor="middle" fontSize="11" fontWeight={j === 0 ? 700 : 400} fill={j === 0 ? "var(--destructive)" : "var(--muted-foreground)"}>
									{T.status[j]}
								</text>
							</g>
						))}

						<text x="14" y={p + PANEL_H - 10} fontSize="11" fill="var(--muted-foreground)">
							{T.captions[i]}
						</text>
					</g>
				);
			})}
		</svg>
	);
}
