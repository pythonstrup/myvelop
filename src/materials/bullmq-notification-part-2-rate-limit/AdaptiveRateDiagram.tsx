// 보내는 속도를 스스로 낮출 때 5초마다 보내는 건수가 오르내리는 모양.
// 5초 100건으로 시작해 429를 받으면 절반으로 낮추고, 429 없이 5초가 지날 때마다 5건씩 올린다.
// 같은 계정을 다른 곳이 5초에 30건씩 쓰므로 우리 몫은 70건이고, 70건을 넘긴 칸에서 429를 받는다.
// 평균선은 그린 칸 전체의 평균이다. 소수가 나오는 칸에는 숫자를 붙이지 않는다.
// 정적 SVG — client 디렉티브 없이 SSR로만 렌더링한다.
const LABELS = {
	ko: {
		title: "속도를 스스로 낮출 때",
		yTitle: "5초에 보내는 건수",
		limit: "계정 한도",
		share: "우리 몫",
		avg: "평균",
		others: "다른 곳이 쓰는 30건",
		xTitle: "시간 · 한 칸에 5초",
		notes: ["429가 없으면 5초마다 5건씩 오르고, 70건을 넘기면 절반이 된다", "오르내리는 동안 평균은 우리 몫보다 낮다"],
		aria: "보내는 속도를 스스로 낮출 때 5초마다 보내는 건수가 어떻게 오르내리는지 그린 그래프. 가로축은 5초 칸으로 나눈 시간이고, 세로축은 5초에 보내는 건수다. 계정 한도는 5초에 100건이고, 다른 곳이 30건을 쓰므로 우리 몫은 70건이다. 속도는 100건에서 시작해 429를 받고 절반인 50건으로 내려간다. 429 없이 5초가 지날 때마다 5건씩 올라 55, 60, 65, 70, 75건이 되고, 70건을 넘긴 75건에서 429를 받아 다시 절반으로 내려간다. 같은 규칙으로 다시 오르다 70건을 넘기자 또 429를 받고 절반으로 내려간다. 그린 칸 전체의 평균은 우리 몫 70건보다 낮다.",
	},
	en: {
		title: "Lowering the rate on your own",
		yTitle: "sent per 5 seconds",
		limit: "account limit",
		share: "our share",
		avg: "average",
		others: "others use 30",
		xTitle: "time · 5 seconds per slot",
		notes: ["up 5 every 5 seconds without a 429, halved once past 70", "the average stays below our share"],
		aria: "A graph of how the number sent per 5 seconds rises and falls when you lower the rate on your own. The horizontal axis is time in 5-second slots, and the vertical axis is the number sent per 5 seconds. The account limit is 100 per 5 seconds, and others use 30, so our share is 70. The rate starts at 100, gets a 429, and drops by half to 50. For every 5 seconds without a 429 it rises by 5, to 55, 60, 65, 70, and 75, and at 75, past 70, it gets a 429 and drops by half again. Under the same rule it climbs again, gets another 429 once it passes 70, and halves. The average over all the slots drawn stays below our share of 70.",
	},
} as const;
type Lang = keyof typeof LABELS;

const W = 480;
const H = 300;
const PL = 38;
const PR = 390;
const BASE = 236;
const K = 1.6;
const LIMIT = 100;
const SHARE = 70;
const SLOTS = 16;
const SW = (PR - PL) / SLOTS;
const y = (v: number) => BASE - v * K;
const sx = (i: number) => PL + i * SW;

// 본문의 규칙대로 칸마다 보내는 건수를 만든다. 70건을 넘긴 칸에서 429를 받고 다음 칸은 절반이 된다.
const RATES: number[] = [];
for (let i = 0, r = LIMIT; i < SLOTS; i += 1) {
	RATES.push(r);
	r = r > SHARE ? r / 2 : r + 5;
}
const AVG = RATES.reduce((sum, v) => sum + v, 0) / RATES.length;

export default function AdaptiveRateDiagram({ lang = "ko" }: { lang?: Lang }) {
	const T = LABELS[lang];
	return (
		<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={T.aria} style={{ display: "block", maxWidth: W, margin: "1.75rem auto" }}>
			<text x="8" y="20" fontSize="14.5" fontWeight="700" fill="var(--foreground)">
				{T.title}
			</text>
			<text x="8" y="48" fontSize="11.5" fontWeight="600" fill="var(--muted-foreground)">
				{T.yTitle}
			</text>

			{/* 70건과 100건 사이는 다른 곳이 쓰는 몫이다. */}
			<rect x={PL} y={y(LIMIT)} width={PR - PL} height={y(SHARE) - y(LIMIT)} fill="rgb(var(--gray))" fillOpacity="0.09" />
			<text x={sx(10.5)} y={y(85) + 4} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
				{T.others}
			</text>

			{/* 눈금선 */}
			<line x1={PL} y1={y(50)} x2={PR} y2={y(50)} stroke="rgb(var(--gray))" strokeOpacity="0.3" strokeDasharray="2 3" />
			<line x1={PL} y1={y(LIMIT)} x2={PR} y2={y(LIMIT)} stroke="rgb(var(--gray))" strokeOpacity="0.7" strokeWidth="1.2" />

			{/* 칸마다 보낸 건수. 우리 몫을 넘긴 부분과 429를 붉게 칠한다. */}
			{RATES.map((v, i) => {
				const x0 = sx(i) + 2;
				const w = SW - 4;
				const over = v > SHARE;
				return (
					<g key={i}>
						<rect x={x0} y={y(v)} width={w} height={BASE - y(v)} fill="var(--accent)" fillOpacity="0.2" />
						{over ? <rect x={x0} y={y(v)} width={w} height={y(SHARE) - y(v)} fill="var(--destructive)" fillOpacity="0.4" /> : null}
						<line x1={x0} y1={y(v)} x2={x0 + w} y2={y(v)} stroke={over ? "var(--destructive)" : "var(--accent)"} strokeWidth="2" />
						{over ? (
							<text x={x0 + w / 2} y={y(v) - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--destructive)">
								429
							</text>
						) : null}
					</g>
				);
			})}

			{/* 우리 몫과 평균 */}
			<line x1={PL} y1={y(SHARE)} x2={PR} y2={y(SHARE)} stroke="var(--foreground)" strokeOpacity="0.75" strokeWidth="1.4" strokeDasharray="6 4" />
			<line x1={PL} y1={y(AVG)} x2={PR} y2={y(AVG)} stroke="var(--accent)" strokeWidth="2" />

			{/* 오른쪽 이름표 */}
			<text x={PR + 6} y={y(LIMIT) + 4} fontSize="11" fill="var(--muted-foreground)">
				{T.limit}
			</text>
			<text x={PR + 6} y={y(SHARE) + 4} fontSize="11" fontWeight="600" fill="var(--foreground)">
				{T.share}
			</text>
			<text x={PR + 6} y={y(AVG) + 4} fontSize="11" fontWeight="700" fill="var(--accent)">
				{T.avg}
			</text>

			{/* 세로축 눈금 */}
			{[LIMIT, SHARE, 50].map((v) => (
				<text key={v} x={PL - 5} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--muted-foreground)">
					{v}
				</text>
			))}

			{/* 시간 축 */}
			<line x1={PL} y1={BASE} x2={PR} y2={BASE} stroke="rgb(var(--gray))" strokeOpacity="0.6" />
			{Array.from({ length: SLOTS + 1 }, (_, i) => (
				<line key={i} x1={sx(i)} y1={BASE} x2={sx(i)} y2={BASE + 4} stroke="rgb(var(--gray))" strokeOpacity="0.6" />
			))}
			<text x={(PL + PR) / 2} y={BASE + 18} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
				{T.xTitle}
			</text>

			<text x={W / 2} y={H - 30} textAnchor="middle" fontSize="12.5" fill="var(--muted-foreground)">
				{T.notes[0]}
			</text>
			<text x={W / 2} y={H - 10} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--accent)">
				{T.notes[1]}
			</text>
		</svg>
	);
}
