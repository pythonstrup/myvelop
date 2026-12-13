import { basename } from 'node:path';
import { type CollectionEntry, getCollection } from 'astro:content';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { toString } from 'mdast-util-to-string';
import noteDatesJson from '../data/note-dates.json';

export type Note = CollectionEntry<'notes'>;
export type NoteLang = 'en' | 'ko';

// Keys are NFC paths relative to src/content/notes, e.g. "ko/학습은 기억이 아니라 이해다.md".
const noteDates = new Map<string, { published: string; updated: string }>(
	Object.entries(noteDatesJson.notes),
);

/** `[[제목]]` 또는 `[[제목|별칭]]`. astro.config.mjs의 remarkWikilinks와 같은 패턴이다. */
export const WIKILINK = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

export function noteLang(note: Note): NoteLang {
	return note.id.startsWith('ko/') ? 'ko' : 'en';
}

export function notesBase(lang: NoteLang) {
	return lang === 'ko' ? '/ko/notes' : '/notes';
}

/** 제텔카스텐 노트는 frontmatter가 없고 파일명이 곧 제목이다. */
export function noteTitle(note: Note) {
	return basename(note.filePath ?? note.id, '.md');
}

export function noteHref(note: Note) {
	return `${notesBase(noteLang(note))}/${note.id.replace(/^(?:en|ko)\//, '')}/`;
}

/** 제목 순. 색인과 백링크처럼 날짜와 상관없는 목록에 쓴다. */
export async function getNotes(lang: NoteLang) {
	return (await getCollection('notes', ({ id }) => id.startsWith(`${lang}/`))).sort((a, b) =>
		noteTitle(a).localeCompare(noteTitle(b), lang),
	);
}

/** `src/content/notes/` 아래의 NFC 상대 경로. note-dates.json의 키와 같다. */
export function noteDateKey(note: Note) {
	// 콘텐츠 저장소의 filePath는 `src/content/notes/...`처럼 앞에 슬래시가 없다.
	const filePath = note.filePath?.replaceAll('\\', '/');
	const marker = 'src/content/notes/';
	const index = filePath?.lastIndexOf(marker) ?? -1;
	if (!filePath || index === -1) {
		throw new Error(`Note ${note.id} has no path under src/content/notes`);
	}
	return filePath.slice(index + marker.length).normalize('NFC');
}

// note-dates.json에 아직 없는 노트가 함께 쓰는 날짜. 한 빌드 안에서는 홈, RSS, 노트 페이지가 같은 값을 본다.
const buildTime = new Date();
const missingWarned = new Set<string>();

/**
 * 발행일은 이 경로를 처음 건드린 커밋의 author date, 수정일은 마지막 커밋의 author date.
 * 값은 `npm run note-dates`가 전체 git 이력에서 읽어 src/data/note-dates.json에 둔다.
 * 노트 파일만 넣고 아직 스크립트를 돌리지 않았다면 빌드를 막지 않고 빌드 시각을 쓴다.
 */
export function noteDatesOf(note: Note) {
	const key = noteDateKey(note);
	const entry = noteDates.get(key);
	if (!entry) {
		if (!missingWarned.has(key)) {
			missingWarned.add(key);
			console.warn(
				`note-dates.json has no entry for ${key}, so the build time is used. Commit the note, then run npm run note-dates.`,
			);
		}
		return { published: buildTime, updated: buildTime };
	}
	const published = new Date(entry.published);
	const updated = new Date(entry.updated);
	if (Number.isNaN(published.valueOf()) || Number.isNaN(updated.valueOf())) {
		throw new Error(`Invalid note date for ${key}`);
	}
	return { published, updated };
}

export interface DatedNote {
	note: Note;
	published: Date;
	updated: Date;
}

/**
 * 처음 커밋된 날의 내림차순. 같은 날이면 제목순이라, 한 커밋에 함께 들어온 노트는 가나다·알파벳으로 갈린다.
 */
export async function getNotesByDate(lang: NoteLang): Promise<DatedNote[]> {
	const notes = await getCollection('notes', ({ id }) => id.startsWith(`${lang}/`));
	return notes
		.map((note) => ({ note, ...noteDatesOf(note) }))
		.sort((a, b) => {
			const byDate = b.published.valueOf() - a.published.valueOf();
			if (byDate !== 0) return byDate;
			return noteTitle(a.note).localeCompare(noteTitle(b.note), lang);
		});
}

export function notesFeedInfo(lang: NoteLang) {
	const ko = lang === 'ko';
	return {
		title: ko ? 'pythonstrup 노트' : 'pythonstrup notes',
		href: ko ? '/ko/notes/rss.xml' : '/notes/rss.xml',
		path: ko ? 'ko/notes/rss.xml' : 'notes/rss.xml',
		description: ko
			? '짧은 노트입니다. 한 편에 주장 하나, 파일명이 제목입니다.'
			: 'Short notes. One claim each, and the filename is the title.',
	};
}

/**
 * 본문 첫 블록의 글자만 메타 설명으로 쓴다. 노트 페이지, 노트 RSS, /llms.txt가 함께 쓴다.
 * 인용·강조·링크 같은 문법 기호는 파서가 벗기고, 줄바꿈은 공백으로 접는다.
 * 위키링크는 파서가 모르는 문법이라 먼저 제목만 남긴다.
 */
export function noteDescription(note: Note) {
	const body = (note.body ?? '').replace(WIKILINK, (_, title: string, alias?: string) => (alias ?? title).trim());
	const first = fromMarkdown(body).children[0];
	return (first ? toString(first) : '').replace(/\s+/g, ' ').trim().slice(0, 160);
}

/** 이 노트를 `[[제목]]`으로 참조하는 다른 노트들. 같은 언어 안에서만 찾는다. */
export function getBacklinks(note: Note, notes: Note[]) {
	const title = noteTitle(note);
	return notes.filter(
		(other) =>
			other.id !== note.id &&
			[...(other.body ?? '').matchAll(WIKILINK)].some((match) => match[1].trim() === title),
	);
}
