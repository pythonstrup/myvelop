// 도달 결과를 웹훅으로 받는 장면(위)과 결과 조회 API로 당겨 오는 장면(아래)을 견준 그림.
// 두 장면 모두 왼쪽이 외부 API, 오른쪽이 우리 쪽이고, 먼저 부르는 쪽의 화살표를 굵게 그려 방향이 뒤집힌 것을 보여 준다.
// 위: 외부 API가 열어 둔 엔드포인트(수신부)를 부르고, 대량 발송 직후에 몰린다.
// 아래: 조회 작업이 물어볼 목록을 읽어 묻고, 종결된 결과를 이력 S3에 넣은 뒤 목록에서 지운다.
// 강조색은 물어볼 목록에만 쓴다. 확정 후 기록으로 없앤 미종결 상태가 이 목록으로 돌아온다.
// 이력 S3 뒤의 파이프라인은 두 장면이 같아서 그리지 않는다. 정적 SVG — client 디렉티브 없이 SSR로만 렌더링한다.
const LABELS = {
	ko: {
		outside: "외부",
		ours: "우리 쪽",
		push: { title: "웹훅으로 받는다", dir: "외부 API가 우리를 부른다" },
		pull: { title: "결과 조회 API로 당겨 온다", dir: "우리가 외부 API에 묻는다" },
		ext: "외부 API",
		extPushSub: "웹훅을 보낸다",
		extPullSub: "결과 조회 API",
		receiver: ["수신부", "검증 · 필터"],
		endpoint: "열어 둔 엔드포인트",
		s3: ["이력 S3", "원본 아카이브"],
		call: "결과를 알려 준다",
		spike: "대량 발송 직후 몰린다",
		poller: ["조회 작업", "정해진 주기로 돈다"],
		ask: "묻는다",
		answer: "종결된 결과",
		limits: ["묻는 속도는 조회 한도에 맞춘다", "폴링 주기만큼 늦게 받는다"],
		list: ["물어볼 목록", "결과를 아직 모르는 메시지"],
		read: "읽는다",
		remove: "종결되면 지운다",
		enqueue: "접수되면 담긴다",
		unresolved: "결정 2에서 없앤 미종결 상태가 다시 생긴다",
		cleanup: "끝내 결과가 오지 않는 메시지는 정리해야 한다",
		caption: "이력 S3 뒤의 파이프라인은 두 방식이 같아서 그리지 않았다.",
		aria: "도달 결과를 웹훅으로 받는 방식과 결과 조회 API로 당겨 오는 방식을 위아래로 견준 그림. 두 장면 모두 왼쪽이 외부 API, 오른쪽이 우리 쪽이다. 위 장면에서는 외부 API가 우리를 부른다. 외부 API가 보낸 웹훅이 우리 쪽에 열어 둔 엔드포인트인 수신부로 들어오고, 수신부가 검증과 필터를 거쳐 이력 S3에 넣는다. 웹훅은 평소에는 거의 없다가 대량 발송 직후에 몰린다. 아래 장면에서는 화살표가 반대로 놓여 우리가 외부 API에 묻는다. 정해진 주기로 도는 조회 작업이 물어볼 목록, 곧 결과를 아직 모르는 메시지를 읽어 외부 API의 결과 조회 API에 묻고, 종결된 결과를 이력 S3에 넣은 뒤 목록에서 지운다. 메시지는 접수되면 목록에 담기고, 끝내 결과가 오지 않는 메시지는 정리해야 한다. 결정 2에서 없앤 미종결 상태가 이 목록으로 다시 생긴다. 묻는 속도는 조회 한도에 맞추고, 결과는 폴링 주기만큼 늦게 받는다. 이력 S3 뒤의 파이프라인은 두 방식이 같아서 그리지 않았다.",
	},
	en: {
		outside: "external",
		ours: "our side",
		push: { title: "Receive by webhook", dir: "the external API calls us" },
		pull: { title: "Pull from the result lookup API", dir: "we ask the external API" },
		ext: "External API",
		extPushSub: "sends webhooks",
		extPullSub: "result lookup API",
		receiver: ["Receiver", "verify · filter"],
		endpoint: "an endpoint we keep open",
		s3: ["History S3", "raw archive"],
		call: "reports results",
		spike: "bursts right after a bulk send",
		poller: ["Lookup job", "runs periodically"],
		ask: "asks",
		answer: "terminal results",
		limits: ["paced to the lookup limit", "a polling interval late"],
		list: ["List to ask about", "messages with no result yet"],
		read: "reads",
		remove: "removes once final",
		enqueue: "added on acceptance",
		unresolved: "the unresolved state decision 2 removed is back",
		cleanup: "messages whose result never comes need cleanup",
		caption: "The pipeline after the history S3 is the same for both and is not drawn.",
		aria: "Receiving delivery results by webhook compared with pulling them from a result lookup API, one scene above the other. In both scenes the external API is on the left and our side is on the right. In the top scene the external API calls us. Webhooks from the external API enter the receiver, an endpoint we keep open on our side, which verifies and filters them and puts them into the history S3. Webhooks are near-silent normally and burst right after a bulk send. In the bottom scene the arrow points the other way and we ask the external API. A lookup job that runs periodically reads the list to ask about, the messages with no result yet, asks the external API's result lookup API, puts the terminal results into the history S3, and removes them from the list. Messages are added to the list on acceptance, and messages whose result never comes need cleanup. The unresolved state that decision 2 removed comes back as this list. Asking is paced to the lookup limit, and results arrive a polling interval late. The pipeline after the history S3 is the same for both and is not drawn.",
	},
} as const;
type Lang = keyof typeof LABELS;

const W = 480;
const H = 404;

// 두 장면이 함께 쓰는 열. 왼쪽이 외부 API, 오른쪽 둘이 우리 쪽이다.
const EXT = { x: 12, w: 108 };
const MID = { x: 216, w: 110 };
const S3 = { x: 368, w: 100 };
const BOUNDARY_X = 168;
const BOX_H = 48;
const midC = MID.x + MID.w / 2;

// 위 장면: 웹훅으로 받는다.
const A = { head: 40, box: 70 };
const A_MID = A.box + BOX_H / 2;
const SPIKE_BASE = 126;
const DIVIDER_Y = 154;

// 아래 장면: 결과 조회 API로 당겨 온다.
const B = { head: 178, box: 190 };
const B_MID = B.box + BOX_H / 2;
const ASK_Y = B_MID - 8;
const ANSWER_Y = B_MID + 8;
// 맨 앞 카드(폭 w - 6)의 가운데를 조회 작업과 맞춘다.
const LIST = { x: 189, y: 278, w: 170 };
const LIST_MID = LIST.y + BOX_H / 2;

export default function PullResultsDiagram({ lang = "ko" }: { lang?: Lang }) {
	const T = LABELS[lang];
	const halo = {
		paintOrder: "stroke",
		stroke: "var(--background, #fff)",
		strokeWidth: 6,
		strokeLinejoin: "round",
	} as const;
	const box = {
		fill: "var(--secondary)",
		stroke: "rgb(var(--gray))",
		strokeOpacity: 0.45,
	} as const;
	// 먼저 부르는 쪽의 화살표. 두 장면에서 방향만 다르고 모양은 같다.
	const initiate = {
		stroke: "var(--foreground)",
		strokeWidth: 2.2,
		markerEnd: "url(#prd-arrow-fg)",
	} as const;
	// 부른 쪽이 돌려받는 응답과 우리 쪽 안의 흐름.
	const flow = {
		stroke: "rgb(var(--gray))",
		strokeOpacity: 0.75,
		strokeWidth: 1.4,
		markerEnd: "url(#prd-arrow)",
	} as const;
	const boundary = {
		stroke: "rgb(var(--gray))",
		strokeOpacity: 0.55,
		strokeDasharray: "3 4",
	} as const;
	const note = { fontSize: 11, fill: "var(--muted-foreground)" } as const;
	const edgeLabel = { fontSize: 11, fontWeight: 600, fill: "var(--foreground)", ...halo } as const;

	const node = (x: number, y: number, w: number, title: string, sub: string) => (
		<g>
			<rect x={x} y={y} width={w} height={BOX_H} rx="8" {...box} />
			<text x={x + w / 2} y={y + BOX_H / 2 - 3} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--foreground)">
				{title}
			</text>
			<text x={x + w / 2} y={y + BOX_H / 2 + 13} textAnchor="middle" fontSize="11" fill="var(--muted-foreground)">
				{sub}
			</text>
		</g>
	);

	const sceneHead = (y: number, title: string, dir: string) => (
		<g>
			<text x="12" y={y} fontSize="13" fontWeight="700" fill="var(--foreground)">
				{title}
			</text>
			<text x={W - 12} y={y} textAnchor="end" fontSize="11.5" fontWeight="600" fill="var(--muted-foreground)">
				{dir}
			</text>
		</g>
	);

	// 평소에는 바닥에 붙어 있다가 대량 발송 직후에 치솟고 잦아드는 모양. 높이는 예시다.
	const spike = `M 128 ${SPIKE_BASE} L 152 ${SPIKE_BASE} L 158 ${SPIKE_BASE - 2} L 163 ${SPIKE_BASE - 20} L 169 ${SPIKE_BASE - 17} L 176 ${SPIKE_BASE - 8} L 186 ${SPIKE_BASE - 3} L 208 ${SPIKE_BASE}`;

	return (
		<svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={T.aria} style={{ display: "block", maxWidth: W, margin: "2rem auto" }}>
			<defs>
				<marker id="prd-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="rgb(var(--gray))" />
				</marker>
				<marker id="prd-arrow-fg" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
					<path d="M 0 1 L 9 5 L 0 9 z" fill="var(--foreground)" />
				</marker>
			</defs>

			{/* 바깥과 우리 쪽을 가르는 경계 */}
			<line x1={BOUNDARY_X} y1="5" x2={BOUNDARY_X} y2="19" {...boundary} />
			<text x={BOUNDARY_X - 8} y="16" textAnchor="end" fontSize="11" fontWeight="600" fill="var(--muted-foreground)">
				{T.outside}
			</text>
			<text x={BOUNDARY_X + 8} y="16" fontSize="11" fontWeight="600" fill="var(--muted-foreground)">
				{T.ours}
			</text>

			{/* 위 장면: 외부 API가 우리 쪽에 열어 둔 엔드포인트를 부른다. */}
			{sceneHead(A.head, T.push.title, T.push.dir)}
			<line x1={BOUNDARY_X} y1={A.box - 16} x2={BOUNDARY_X} y2={SPIKE_BASE + 4} {...boundary} />

			<line x1={EXT.x + EXT.w} y1={A_MID} x2={MID.x - 4} y2={A_MID} {...initiate} />
			<text x={BOUNDARY_X} y={A_MID - 8} textAnchor="middle" {...edgeLabel}>
				{T.call}
			</text>
			<path d={spike} fill="none" stroke="var(--background, #fff)" strokeWidth="5" strokeLinejoin="round" />
			<path d={spike} fill="none" stroke="var(--foreground)" strokeOpacity="0.8" strokeWidth="1.6" strokeLinejoin="round" />
			<text x={BOUNDARY_X} y={SPIKE_BASE + 14} textAnchor="middle" {...note} {...halo}>
				{T.spike}
			</text>

			<line x1={MID.x + MID.w} y1={A_MID} x2={S3.x - 4} y2={A_MID} {...flow} />

			{node(EXT.x, A.box, EXT.w, T.ext, T.extPushSub)}
			{node(MID.x, A.box, MID.w, T.receiver[0], T.receiver[1])}
			{/* 밖에서 들어오는 요청을 받는 구멍 */}
			<rect x={MID.x - 3} y={A_MID - 8} width="6" height="16" rx="1.5" fill="var(--foreground)" />
			<text x={midC} y={A.box - 8} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--foreground)">
				{T.endpoint}
			</text>
			{node(S3.x, A.box, S3.w, T.s3[0], T.s3[1])}

			<line x1="12" y1={DIVIDER_Y} x2={W - 12} y2={DIVIDER_Y} stroke="rgb(var(--gray))" strokeOpacity="0.3" />

			{/* 아래 장면: 우리가 외부 API에 묻고, 종결된 결과를 돌려받는다. */}
			{sceneHead(B.head, T.pull.title, T.pull.dir)}
			<line x1={BOUNDARY_X} y1={B.box - 6} x2={BOUNDARY_X} y2={B.box + BOX_H + 6} {...boundary} />

			<line x1={MID.x} y1={ASK_Y} x2={EXT.x + EXT.w + 4} y2={ASK_Y} {...initiate} />
			<text x={BOUNDARY_X} y={ASK_Y - 8} textAnchor="middle" {...edgeLabel}>
				{T.ask}
			</text>
			<line x1={EXT.x + EXT.w} y1={ANSWER_Y} x2={MID.x - 4} y2={ANSWER_Y} {...flow} strokeDasharray="4 3" />
			<text x={BOUNDARY_X} y={ANSWER_Y + 16} textAnchor="middle" {...note} {...halo}>
				{T.answer}
			</text>

			<line x1={MID.x + MID.w} y1={B_MID} x2={S3.x - 4} y2={B_MID} {...flow} />

			{node(EXT.x, B.box, EXT.w, T.ext, T.extPullSub)}
			{node(MID.x, B.box, MID.w, T.poller[0], T.poller[1])}
			{node(S3.x, B.box, S3.w, T.s3[0], T.s3[1])}

			{/* 조회 한도와 폴링 주기 */}
			<text x="12" y="268" {...note}>
				{T.limits[0]}
			</text>
			<text x="12" y="284" {...note}>
				{T.limits[1]}
			</text>

			{/* 물어볼 목록과 조회 작업 사이: 읽고, 종결되면 지운다. */}
			<line x1={midC - 25} y1={LIST.y - 2} x2={midC - 25} y2={B.box + BOX_H + 4} {...flow} />
			<text x={midC - 31} y="263" textAnchor="end" {...note}>
				{T.read}
			</text>
			<line x1={midC + 25} y1={B.box + BOX_H} x2={midC + 25} y2={LIST.y - 4} {...flow} />
			<text x={midC + 31} y="263" {...note}>
				{T.remove}
			</text>

			{/* 접수된 메시지가 목록에 들어온다. */}
			<line x1={W - 14} y1={LIST_MID} x2={LIST.x + LIST.w + 4} y2={LIST_MID} {...flow} />
			<text x={(LIST.x + LIST.w + W - 14) / 2} y={LIST_MID - 8} textAnchor="middle" {...note}>
				{T.enqueue}
			</text>

			{/* 물어볼 목록: 여러 건이 쌓인 카드로 그리고 강조색을 쓴다. */}
			<rect x={LIST.x + 6} y={LIST.y + 6} width={LIST.w - 6} height={BOX_H} rx="8" fill="var(--secondary)" stroke="var(--accent)" strokeOpacity="0.35" />
			<rect x={LIST.x + 3} y={LIST.y + 3} width={LIST.w - 6} height={BOX_H} rx="8" fill="var(--secondary)" stroke="var(--accent)" strokeOpacity="0.5" />
			<rect x={LIST.x} y={LIST.y} width={LIST.w - 6} height={BOX_H} rx="8" fill="var(--secondary)" />
			<rect x={LIST.x} y={LIST.y} width={LIST.w - 6} height={BOX_H} rx="8" fill="var(--accent)" fillOpacity="0.12" stroke="var(--accent)" strokeWidth="1.6" />
			<text x={LIST.x + (LIST.w - 6) / 2} y={LIST.y + BOX_H / 2 - 3} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--accent)">
				{T.list[0]}
			</text>
			<text x={LIST.x + (LIST.w - 6) / 2} y={LIST.y + BOX_H / 2 + 13} textAnchor="middle" fontSize="11" fill="var(--foreground)">
				{T.list[1]}
			</text>
			<text x={midC} y="350" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="var(--accent)">
				{T.unresolved}
			</text>
			<text x={midC} y="366" textAnchor="middle" {...note}>
				{T.cleanup}
			</text>

			<text x={W / 2} y={H - 10} textAnchor="middle" fontSize="11.5" fill="var(--muted-foreground)">
				{T.caption}
			</text>
		</svg>
	);
}
