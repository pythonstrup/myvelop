// Homepage copy and the hand-kept first-visit list.
// Topic hubs name series that already exist. They do not invent a theme.
// /llms.txt groups its post list by the same start-here list and topic hubs.

import { LLM_GATEWAY_GUIDE_PATH } from './llm-gateway-guide';

export type Lang = 'en' | 'ko';

/** Latest posts on the homepage. Blog pagination stays five per page. */
export const HOME_RECENT_POSTS = 3;

/** Notes shown under Recent notes. The notes index stays a hand-written keyword index. */
export const HOME_RECENT_NOTES = 5;

export interface TopicHub {
	title: Record<Lang, string>;
	summary: Record<Lang, string>;
	/** Series frontmatter value, per language. */
	series: Record<Lang, string>;
	/** Locale-less path of a guide page. Without one, the entry link opens the first post of the series. */
	href?: string;
	hrefLabel?: Record<Lang, string>;
}

export const topicHubs: TopicHub[] = [
	{
		title: { en: 'LLM gateway and proxy', ko: 'LLM 게이트웨이와 프록시' },
		summary: {
			en: 'How a gateway gathers repeated provider calls into one layer, what a LiteLLM proxy shows once calls go through it, when prompt caching pays off, and where a semantic cache should not be used.',
			ko: '프로바이더 API를 직접 부를 때 반복되는 일을 게이트웨이가 어디로 모으는지, LiteLLM 프록시에 호출을 모으면 무엇이 보이는지, 프롬프트 캐시가 언제 이득인지, 시맨틱 캐시를 어디에 쓰면 안 되는지를 이어서 읽습니다.',
		},
		series: { en: 'Running LLM APIs', ko: 'LLM API 운영' },
		href: LLM_GATEWAY_GUIDE_PATH,
		hrefLabel: { en: 'Reading path', ko: '읽기 순서' },
	},
	{
		title: { en: 'Concurrency control and database locking', ko: '동시성 제어와 DB 락' },
		summary: {
			en: 'The series runs from a single UPDATE through pessimistic locks, Lettuce distributed locks, AOP, and a ticketing system.',
			ko: 'UPDATE 한 줄부터 비관적 락, Lettuce 분산 락, AOP, 티켓팅까지 이어지는 연재입니다.',
		},
		series: { en: 'Concurrency Control', ko: '동시성 제어' },
	},
	{
		title: { en: 'Designing a Notification Server', ko: '알림 서버 설계하기' },
		summary: {
			en: 'The series on the trade-offs behind a notification server: where to hand off delivery, how to respect rate limits, and where delivery history lives and how to read it.',
			ko: '알림 서버를 설계하며 따지는 트레이드오프를 다루는 연재입니다. 발송을 어디에 맡길지, 외부 API의 한도를 어떻게 지킬지, 발송 이력을 어디에 쌓고 어떻게 읽을지를 다룹니다.',
		},
		series: { en: 'Designing a Notification Server', ko: '알림 서버 설계하기' },
	},
	{
		title: { en: 'Parquet and S3', ko: 'Parquet와 S3' },
		summary: {
			en: 'A walk through the inside of a Parquet file, and an experiment querying JSONL on S3 without Parquet.',
			ko: 'Parquet 파일의 안쪽을 따라간 글과, Parquet 없이 S3의 JSONL을 조회해 본 글입니다.',
		},
		series: { en: 'Parquet and S3', ko: 'Parquet와 S3' },
	},
];

/**
 * REVIEW: seeded by hand. There are no page analytics, so this is not a popularity ranking.
 * The order here is the order on the homepage. Edit the slugs, or replace them, when you know
 * which posts you want a first-time reader to open.
 *
 * Seeded to cover the themes a new reader actually finds here:
 * - llm-gateway: opens the LLM gateway comparison (series order 1)
 * - concurrency-single-update: the first post in the concurrency series
 * - notification-server-part-1-delegating-delivery: opens the notification series
 * - exclusion-constraint-booking: database locking, outside that series
 * - passwordless-db-access-least-privilege: a pod reaching RDS without a password
 */
export const startHereSlugs = [
	'llm-gateway',
	'concurrency-single-update',
	'notification-server-part-1-delegating-delivery',
	'exclusion-constraint-booking',
	'passwordless-db-access-least-privilege',
] as const;

export const homeCopy = {
	en: {
		eyebrow: 'pythonstrup',
		title: 'Notes from a journey of growing one step at a time',
		intro:
			'A place where I write down what I learn and the problems I run into while building things — the daily questions, how I solved them, and notes worth revisiting.',
		blog: 'Blog',
		notes: 'Notes',
		about: 'About',
		startTitle: 'Start here',
		startLead: 'A short list I keep by hand for a first visit.',
		topicsTitle: 'Topics',
		topicsLead: 'Series already on the site, grouped as places to start.',
		startSeries: 'Start with part 1',
		postsTitle: 'Recent posts',
		postsAll: 'View all posts',
		notesTitle: 'Recent notes',
		notesIndex: 'Notes index',
		notesRss: 'Notes RSS',
	},
	ko: {
		eyebrow: 'pythonstrup',
		title: '한 걸음씩 성장하는 개발 여정을 기록합니다',
		intro:
			'개발하며 배우고 부딪힌 것들을 남기는 공간입니다. 그날그날의 고민과 해결 과정, 그리고 다시 꺼내 볼 만한 내용을 차곡차곡 정리합니다.',
		blog: '블로그',
		notes: '노트',
		about: '소개',
		startTitle: '여기서 시작',
		startLead: '처음 온 분을 위해 직접 골라 둔 글입니다.',
		topicsTitle: '주제',
		topicsLead: '이미 연재로 묶여 있는 글들입니다. 어디서 들어갈지 고르게 모아 두었습니다.',
		startSeries: '1편부터 읽기',
		postsTitle: '최근 글',
		postsAll: '글 전체 보기',
		notesTitle: '최근 노트',
		notesIndex: '노트 색인',
		notesRss: '노트 RSS',
	},
} as const;
