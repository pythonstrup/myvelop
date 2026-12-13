// 그룹 JSON 하나를 수신자당 1행으로 펼치는 그림.
// 위: entries가 중첩된 그룹 객체 하나. 가운데: 펼친 표 3행, 그룹 필드가 행마다 복제된다.
// 아래: 반복된 template_type 열은 사전 한 칸과 번호로 저장되고, variables는 MAP으로 담긴다.
// 필드는 일부만 옮겼고 값은 자리표시 값이다. 정적 SVG — client 디렉티브 없이 SSR로만 렌더링한다.
const LABELS = {
	ko: {
		source: "그룹 객체 하나",
		flatten: "한 번 펼친다 · 수신자 1명이 1행",
		groupCols: "그룹 필드 · 행마다 복제",
		entryCols: "엔트리 필드",
		column: "열",
		dict: "사전",
		codes: "번호",
		dictNote: "반복된 값은 행마다 번호 하나로 줄어든다",
		mapTitle: "열 · 예외",
		mapNote: ["템플릿마다 키가 달라서", "고정 컬럼으로 펴지 않고", "MAP으로 담아 키로 꺼낸다"],
		caption: "필드는 일부만 옮겼고 값은 예시다.",
		aria: "그룹 JSON 하나를 수신자당 1행으로 펼치는 그림. 위쪽은 dt=2026-07-29/g-01.json 객체 하나로, 그룹 필드 group_id, sent_at, template_type과 함께 entries 배열에 엔트리 셋이 중첩돼 있고 엔트리마다 message_id, user_id, status, variables가 있다. 한 번 펼치면 가운데 표처럼 수신자 1명이 1행이 되고, 그룹 필드 세 열은 세 행 모두에 같은 값 g-01, 2026-07-29, tpl-a로 복제된다. 아래 왼쪽은 반복된 template_type 열이 사전 한 칸(0 = tpl-a)과 행마다 번호 0, 0, 0으로 저장되는 사전 인코딩이다. 아래 오른쪽은 예외인 variables 열로, 템플릿마다 키가 달라서 고정 컬럼으로 펴지 않고 MAP으로 담아 키로 꺼낸다. 필드는 일부만 옮겼고 값은 예시다.",
	},
	en: {
		source: "one group object",
		flatten: "flatten once · a row per recipient",
		groupCols: "group fields · copied onto every row",
		entryCols: "entry fields",
		column: "column",
		dict: "dictionary",
		codes: "indexes",
		dictNote: "each repeat shrinks to an index",
		mapTitle: "column · the exception",
		mapNote: ["keys differ per template, so", "instead of fixed columns it", "goes in a MAP, read by key"],
		caption: "Only some fields are shown; values are examples.",
		aria: "One group JSON flattened into a row per recipient. At the top is a single object, dt=2026-07-29/g-01.json, with the group fields group_id, sent_at, and template_type and three entries nested in the entries array, each holding message_id, user_id, status, and variables. Flattened once, as in the table in the middle, one recipient becomes one row and the three group-field columns are copied onto all three rows with the same values g-01, 2026-07-29, and tpl-a. Bottom left, dictionary encoding stores the repeated template_type column as one dictionary entry (0 = tpl-a) and an index per row, 0, 0, 0. Bottom right is the exception, the variables column: keys differ per template, so instead of fixed columns it goes into a MAP and values are read by key. Only some fields are shown and the values are examples.",
	},
} as const;
type Lang = keyof typeof LABELS;

const W = 480;
const MONO = 'ui-monospace, "SF Mono", Menlo, monospace';
const CH = 6.6; // 11px 고정폭 글자 하나의 폭(근사)

const SRC = { x: 8, y: 28, w: 464, h: 110 };
const LINE0 = 48;
const LINE_H = 16;
const ENTRIES = [
	{ id: "m-1", user: 101, status: "ACCEPTED" },
	{ id: "m-2", user: 102, status: "FAILED" },
	{ id: "m-3", user: 103, status: "ACCEPTED" },
];

const ARROW_X = 200;

const COLS = [
	{ key: "group_id", w: 62, group: true },
	{ key: "sent_at", w: 76, group: true },
	{ key: "template_type", w: 96, group: true },
	{ key: "user_id", w: 58, group: false },
	{ key: "status", w: 66, group: false },
	{ key: "variables", w: 66, group: false },
];
const COL_GAP = 6;
const TABLE_W = COLS.reduce((a, c) => a + c.w, 0) + COL_GAP;
const TABLE_X = (W - TABLE_W) / 2;
// 그룹 필드와 엔트리 필드 사이에만 틈을 둔다.
const COL_X = COLS.reduce<number[]>((xs, c, i) => {
	const start = i === 0 ? TABLE_X : xs[i - 1] + COLS[i - 1].w;
	xs.push(start + (i > 0 && COLS[i - 1].group && !c.group ? COL_GAP : 0));
	return xs;
}, []);
const colEnd = (i: number) => COL_X[i] + COLS[i].w;
const colMid = (i: number) => COL_X[i] + COLS[i].w / 2;
const ROWS = ENTRIES.map((e) => ["g-01", "2026-07-29", "tpl-a", String(e.user), e.status, "{…}"]);
const TABLE_Y = 206;
const ROW_H = 22;
const TABLE_END = TABLE_Y + ROW_H * (ROWS.length + 1);

const C_Y = 318;
const C_H = 92;
const DICT = { x: 8, w: 228 };
const MAP = { x: 244, w: 228 };
const H = C_Y + C_H + 30;

export default function FlattenDiagram({ lang = "ko" }: { lang?: Lang }) {
	const T = LABELS[lang];
	const box = {
		fill: "var(--secondary)",
		stroke: "rgb(var(--gray))",
		strokeOpacity: 0.45,
	} as const;
	const cell = {
		stroke: "rgb(var(--gray))",
		strokeOpacity: 0.35,
	} as const;
	const connector = {
		stroke: "rgb(var(--gray))",
		strokeOpacity: 0.7,
		strokeWidth: 1.3,
		strokeDasharray: "3 3",
		markerEnd: "url(#fd-arrow)",
	} as const;
	const entryX = SRC.x + 12 + CH * 2;

	return (
		<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={T.aria} style={{ display: "block", maxWidth: W, margin: "1.75rem auto" }}>
			<defs>
				<marker id="fd-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
			</defs>

			{/* 위: 원본 그룹 객체 */}
			<text x="12" y="18" fontSize="12" fontWeight="700" fill="var(--foreground)">
				{T.source}
			</text>
			<text x={W - 12} y="18" textAnchor="end" fontSize="11" fontFamily={MONO} fill="var(--muted-foreground)">
				dt=2026-07-29/g-01.json
			</text>
			<rect x={SRC.x} y={SRC.y} width={SRC.w} height={SRC.h} rx="8" {...box} />
			<g fontFamily={MONO} fontSize="11" fill="var(--foreground)">
				<text x={SRC.x + 12} y={LINE0}>
					{"{"}
					<tspan fill="var(--accent)" fontWeight="600">
						group_id:g-01
					</tspan>
					{", "}
					<tspan fill="var(--accent)" fontWeight="600">
						sent_at:2026-07-29
					</tspan>
					{", "}
					<tspan fill="var(--accent)" fontWeight="600">
						template_type:tpl-a
					</tspan>
					{","}
				</text>
				<text x={SRC.x + 12 + CH} y={LINE0 + LINE_H}>
					entries:[
				</text>
				{ENTRIES.map((e, i) => (
					<text key={e.id} x={entryX} y={LINE0 + LINE_H * (i + 2)}>
						{`{message_id:${e.id}, user_id:${e.user}, status:${e.status}, variables:{…}}${i < ENTRIES.length - 1 ? "," : ""}`}
					</text>
				))}
				<text x={SRC.x + 12 + CH} y={LINE0 + LINE_H * 5}>
					{"]}"}
				</text>
			</g>

			{/* 펼친다 */}
			<line x1={ARROW_X} y1={SRC.y + SRC.h + 4} x2={ARROW_X} y2={SRC.y + SRC.h + 38} stroke="rgb(var(--gray))" strokeOpacity="0.7" strokeWidth="1.4" markerEnd="url(#fd-arrow)" />
			<text x={ARROW_X + 12} y={SRC.y + SRC.h + 26} fontSize="11.5" fontWeight="600" fill="var(--foreground)">
				{T.flatten}
			</text>

			{/* 가운데: 수신자당 1행 */}
			<text x={(COL_X[0] + colEnd(2)) / 2} y={TABLE_Y - 12} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--accent)">
				{T.groupCols}
			</text>
			<line x1={COL_X[0]} y1={TABLE_Y - 6} x2={colEnd(2)} y2={TABLE_Y - 6} stroke="var(--accent)" strokeOpacity="0.6" strokeWidth="1.5" />
			<text x={(COL_X[3] + colEnd(5)) / 2} y={TABLE_Y - 12} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="var(--muted-foreground)">
				{T.entryCols}
			</text>
			<line x1={COL_X[3]} y1={TABLE_Y - 6} x2={colEnd(5)} y2={TABLE_Y - 6} stroke="rgb(var(--gray))" strokeOpacity="0.5" strokeWidth="1.5" />

			<g fontFamily={MONO} fontSize="11">
				{COLS.map((c, i) => (
					<g key={c.key}>
						<rect x={COL_X[i]} y={TABLE_Y} width={c.w} height={ROW_H} fill="var(--secondary)" {...cell} />
						<text x={colMid(i)} y={TABLE_Y + 15} textAnchor="middle" fontWeight="700" fill="var(--foreground)">
							{c.key}
						</text>
						{ROWS.map((row, r) => {
							const y = TABLE_Y + ROW_H * (r + 1);
							return (
								<g key={r}>
									<rect
										x={COL_X[i]}
										y={y}
										width={c.w}
										height={ROW_H}
										fill={c.group ? "var(--accent)" : "var(--background)"}
										fillOpacity={c.group ? 0.12 : 1}
										{...cell}
									/>
									<text x={colMid(i)} y={y + 15} textAnchor="middle" fill={c.group ? "var(--accent)" : "var(--foreground)"} fontWeight={c.group ? 600 : 400}>
										{row[i]}
									</text>
								</g>
							);
						})}
					</g>
				))}
			</g>

			{/* 아래로 잇는 선: template_type은 사전으로, variables는 MAP으로 */}
			<line x1={colMid(2)} y1={TABLE_END + 2} x2={colMid(2)} y2={C_Y - 2} {...connector} />
			<line x1={colMid(5)} y1={TABLE_END + 2} x2={colMid(5)} y2={C_Y - 2} {...connector} />

			{/* 아래 왼쪽: 사전 인코딩 */}
			<rect x={DICT.x} y={C_Y} width={DICT.w} height={C_H} rx="8" {...box} />
			<text x={DICT.x + 12} y={C_Y + 18} fontSize="11.5">
				<tspan fontFamily={MONO} fontSize="11" fontWeight="700" fill="var(--accent)">
					template_type
				</tspan>
				<tspan dx="5" fontWeight="600" fill="var(--muted-foreground)">
					{T.column}
				</tspan>
			</text>
			<text x={DICT.x + 12} y={C_Y + 42} fontSize="11" fill="var(--muted-foreground)">
				{T.dict}
			</text>
			<rect x={DICT.x + 88} y={C_Y + 29} width="76" height="19" rx="4" fill="var(--accent)" fillOpacity="0.12" stroke="var(--accent)" strokeOpacity="0.6" />
			<text x={DICT.x + 126} y={C_Y + 42} textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="600" fill="var(--accent)">
				0 = tpl-a
			</text>
			<text x={DICT.x + 12} y={C_Y + 64} fontSize="11" fill="var(--muted-foreground)">
				{T.codes}
			</text>
			{[0, 1, 2].map((k) => (
				<g key={k}>
					<rect x={DICT.x + 88 + k * 24} y={C_Y + 51} width="19" height="19" rx="4" fill="var(--accent)" fillOpacity="0.12" stroke="var(--accent)" strokeOpacity="0.6" />
					<text x={DICT.x + 97.5 + k * 24} y={C_Y + 64} textAnchor="middle" fontFamily={MONO} fontSize="11" fontWeight="600" fill="var(--accent)">
						0
					</text>
				</g>
			))}
			<text x={DICT.x + 12} y={C_Y + 84} fontSize="11" fill="var(--foreground)">
				{T.dictNote}
			</text>

			{/* 아래 오른쪽: variables는 MAP */}
			<rect x={MAP.x} y={C_Y} width={MAP.w} height={C_H} rx="8" {...box} />
			<text x={MAP.x + 12} y={C_Y + 18} fontSize="11.5">
				<tspan fontFamily={MONO} fontSize="11" fontWeight="700" fill="var(--foreground)">
					variables
				</tspan>
				<tspan dx="5" fontWeight="600" fill="var(--muted-foreground)">
					{T.mapTitle}
				</tspan>
			</text>
			{T.mapNote.map((line, k) => (
				<text key={line} x={MAP.x + 12} y={C_Y + 44 + k * 18} fontSize="11" fill={k === T.mapNote.length - 1 ? "var(--foreground)" : "var(--muted-foreground)"}>
					{line}
				</text>
			))}

			<text x={W / 2} y={H - 10} textAnchor="middle" fontSize="11.5" fill="var(--muted-foreground)">
				{T.caption}
			</text>
		</svg>
	);
}
