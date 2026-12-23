#!/usr/bin/env python3
"""Валидатор «Златой цепи». Запуск: python3 tools/validate.py [--texts папка] [--report файл.md]
Проверяет: 1) схему ударений каждой строки против заявленного размера; 2) три неверных варианта в «Починке строки»;
3) источник и права каждого текста; 4) состав листов 610; 5) остальные механики: рифмовку рассыпанных строф, продолжения,
слоги хокку, размер и рифму лимериков, счёт звуков, осколки слов, варианты черновиков. Смысл вариантов программа не проверяет: он помечен отдельно."""
import json, os, re, sys, glob
HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(HERE, '..', 'data')
P = json.load(open(os.path.join(DATA, 'poems.json'), encoding='utf-8')); T = json.load(open(os.path.join(DATA, 'tasks.json'), encoding='utf-8'))
ACC = '\u0301'; VOW = 'аеёиоуыэюя'
CELL = {k: v['cell'] for k, v in T['meters'].items()}; NAME = {k: v['n'] for k, v in T['meters'].items()}
err, warn, table = [], [], {}
arg = lambda n: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else None

def words(s): return re.findall(r'[А-Яа-яЁё' + ACC + ']+', s)
LIGHT = set('его её ему она оно они меня тебя себя тебе себе моя моё мои моей моих твоя твоё твои твоей твоих своя своё свои своей своих мою твою свою моим твоим своим какой какая такой'.split())
WEAK = set('между перед против чтобы или через изо слышишь вчера'.split())   # служебные двусложные слова: удар слабый в любом размере; «слышишь» и «вчера» — у Некрасова и Никитина стоят на слабом месте
def pattern(s):
    """1 — ударный слог, 0 — безударный, ? — односложное слово (может нести удар, может не нести),
    ~ — удар служебного слова («между», «или»), + — удар двусложного местоимения: в трёхсложных размерах он лёгкий и на слабом месте разрешён."""
    out = ''; shifted = False
    for w in words(s):
        v = [i for i, c in enumerate(w) if c.lower() in VOW]
        if not v: continue
        a = [i for i in v if w[i + 1:i + 2] == ACC]
        if len(v) == 1: out += '1' if a else '?'; shifted = bool(a); continue
        if not a and shifted: out += '0' * len(v); shifted = False; continue   # «за́ морем»: удар перешёл на предлог
        shifted = False
        if len(a) != 1: err.append(f'слово «{w}»: ударений {len(a)}, нужно ровно одно'); return None
        hit = '~' if w.replace(ACC, '').lower() in WEAK else '+' if w.replace(ACC, '').lower() in LIGHT else '1'
        out += ''.join(hit if i == a[0] else '0' for i in v)
    return out
def scheme(m, feet, n):
    c = CELL[m]; last = (feet - 1) * len(c) + c.index('1')
    return ''.join(c[i % len(c)] if i <= last else '0' for i in range(n)), last
def fits(p, m, feet):
    """(подходит?, причина, сколько ударов пропущено). Удар на слабом месте в многосложном слове запрещён,
    последний удар строки обязателен, после него не больше двух тихих слогов."""
    s, last = scheme(m, feet, len(p))
    if not last < len(p) <= last + 3: return False, f'слогов {len(p)}, для {feet} стоп нужно {last+1}–{last+3}', 0
    for i, (a, b) in enumerate(zip(p, s)):
        light = a == '~' or len(CELL[m]) == 3 and (a == '+' or (m == 'anapest' and i == 0))   # лёгкий удар и первый слог анапеста
        if a in '1+~' and b == '0' and not light: return False, f'удар на слабом слоге {i+1}', 0
    if p[last] == '0': return False, 'нет последнего удара', 0
    return True, '', sum(1 for a, b in zip(p, s) if b == '1' and a == '0')
def any_fit(p, m, feets):
    r = [fits(p, m, f) for f in feets]
    return next((x for x in r if x[0]), r[0])

REDUCE = str.maketrans({'о': 'а', 'я': 'и', 'е': 'и', 'ё': 'о', 'э': 'и', 'ю': 'у'})
def rhyme(s):
    """Звучание от ударной гласной до конца; у открытого слога добавляется опорный согласный."""
    w = words(s)[-1].lower(); v = [i for i, c in enumerate(w) if c in VOW]
    a = next((i for i in v if w[i + 1:i + 2] == ACC), v[0])
    tail = w[a + 1:].replace(ACC, ''); st = {'я': 'а', 'ё': 'о', 'е': 'э', 'ю': 'у', 'ы': 'и'}.get(w[a], w[a])
    tail = re.sub(r'ться$|тся$', 'ца', tail); tail = re.sub('ый$|ой$', 'ай', tail); tail = re.sub(r'[бвгдзж](?=[кпстфхцчшщ])', lambda m: dict(zip('бвгдзж', 'пфктсш'))[m.group()], tail); tail = tail.replace('стн', 'сн').translate(REDUCE); tail = re.sub(r'ий$', 'и', tail)
    tail = re.sub(r'(.)\1', r'\1', tail)
    if tail and tail[-1] in 'бвгдзж': tail = tail[:-1] + dict(zip('бвгдзж', 'пфктсш'))[tail[-1]]
    if not tail: return (w[a - 1] if a else '') + st
    return st + tail

def put(line, answer, repl):
    n = len(re.findall(r'(?<![А-Яа-яЁё])' + re.escape(answer) + r'(?![А-Яа-яЁё' + ACC + '])', line, re.I))
    if n < 1: return None
    i = [m for m in re.finditer(r'(?<![А-Яа-яЁё])' + re.escape(answer) + r'(?![А-Яа-яЁё' + ACC + '])', line, re.I)][-1]
    return line[:i.start()] + repl + line[i.end():]

try:
    import pymorphy3; M = pymorphy3.MorphAnalyzer()
    def pos(w): return {str(p.tag.POS) for p in M.parse(w) if p.score > .03}
except ImportError:
    M = None; warn.append('pymorphy3 не установлен: часть речи не проверена')

plain = lambda s: s.replace(ACC, '')
# 0. текст и ударения одной строки должны совпадать буква в букву
items = [('стихотворение', p) for p in P['poems']] + [(k, x) for k in ('fix', 'rare', 'date', 'trope', 'meter', 'telegraf', 'who', 'prod', 'strofa', 'zvuk') for x in T[k]]
for k, x in items:
    for a, b in zip(x['text'], x['stress']):
        if plain(b) != a: err.append(f"{k} {x.get('id')}: строка с ударениями не равна тексту: {a} / {b}")

# 1. размер
rows = []; free = []; missed = total = 0
for p in P['poems']:
    if p['meter'] == 'free':
        if not p.get('free'): err.append(f"размер · {p['id']}: не проверяется, а причина не указана")
        free.append((p['id'], p.get('free'))); continue
    for a, s in zip(p['text'], p['stress']):
        if not a: continue
        q = pattern(s); total += 1
        ok, why, miss = any_fit(q, p['meter'], p['feet']) if q else (False, 'нет схемы', 0)
        missed += bool(miss); rows.append((p['title'] if 'title' in p else p['id'], a, q, ok, why, miss))
        if not ok: err.append(f"размер · {p['id']}: «{a}» [{q}] — {why}")
table['poems'] = rows
uniq = []
for x in T['meter']:
    q = pattern(x['stress'][0]); good = [(m, f) for m in CELL for f in range(2, 7) if q and fits(q, m, f)[0]]
    ok = good == [(x['meter'], x['feet'])]
    uniq.append((x['id'], x['text'][0], q, good, ok, fits(q, x['meter'], x['feet'])[2]))
    if not ok: err.append(f"бочонок · {x['id']}: «{x['text'][0]}» [{q}] подходит к {good}, заявлено {(x['meter'], x['feet'])}")
table['meter'] = uniq

# 2. «Починка строки»: по одному варианту на рифму, размер и смысл
fx = []
for x in T['fix']:
    src = P['sources'][x['src']]; line = x['stress'][x['line']]; m, f = src['meter'], src['feet']
    allw = [x['answer']] + [b['w'] for b in x['break'].values()]
    if list(x['break']) != ['rhyme', 'metre', 'sense']: err.append(f"починка · {x['id']}: нужны ровно rhyme, metre, sense")
    if len({w.lower() for w in allw}) != 4: err.append(f"починка · {x['id']}: повторяются варианты")
    pw = next(w for s in x['stress'] for w in words(s) if plain(w).lower() == x['partner'].lower()); key = rhyme(pw)
    want = {'answer': (1, 1), 'rhyme': (0, 1), 'metre': (1, 0), 'sense': (1, 1)}; cells = {}
    for role, o in [('answer', {'w': x['answer'], 's': x['answer_s']})] + list(x['break'].items()):
        q = pattern(put(line, x['answer_s'], o['s']) or ''); r = rhyme(o['s']) == key; t = bool(q) and any_fit(q, m, f)[0]
        cells[role] = (o['w'], r, t)
        if (int(r), int(t)) != want[role]: err.append(f"починка · {x['id']}: «{o['w']}» ({role}) рифма {'да' if r else 'нет'}, размер {'да' if t else 'нет'}")
        if M and x['pos'] not in pos(o['w']) : err.append(f"починка · {x['id']}: «{o['w']}» — {pos(o['w'])}, нужна {x['pos']}")
        if abs(len(o['w']) - len(x['answer'])) > 4: err.append(f"починка · {x['id']}: «{o['w']}» слишком отличается по длине")
    fx.append((x['id'], x['partner'], cells))
table['fix'] = fx

# 2б. «Редкое слово»: лишнее слово ломает размер или рифму, иначе нужна причина словами
rr = []
for x in T['rare']:
    src = P['sources'][x['src']]; m, f = src['meter'], src['feet']; line = x['stress'][x['line']]
    q = pattern(line); base = any_fit(q, m, f)
    if not base[0]: err.append(f"редкое · {x['id']}: «{x['text'][x['line']]}» [{q}] {base[1]}")
    key = None
    if x.get('partner'): key = rhyme(next(w for s in x['stress'] for w in words(s) if plain(w).lower() == x['partner'].lower()))
    if key and rhyme(x['answer_s']) != key: err.append(f"редкое · {x['id']}: ответ не рифмуется с «{x['partner']}»")
    for o in x['ins']:
        q = pattern(put(line, x['answer_s'], o['s'])); b = []
        if not any_fit(q, m, f)[0]: b.append('размер')
        if key and rhyme(o['s']) != key: b.append('рифму')
        if not b and not o.get('why'): err.append(f"редкое · {x['id']}: «{o['w']}» подходит и по размеру, и по рифме, а причина не указана")
        rr.append((x['id'], x['answer'], o['w'], ' и '.join(b) or 'смысл: ' + o.get('why', '')))
table['rare'] = rr

# 3. источники, права, повторы вариантов
for k, s in P['sources'].items():
    if not re.match(r'https?://', s.get('source_url') or ''): err.append(f'источник {k}: нет source_url')
    if s.get('rights') not in ('public_domain', 'excerpt_only'): err.append(f'источник {k}: нет статуса прав')
for k, x in items:
    if x['src'] not in P['sources']: err.append(f"{x.get('id')}: неизвестный источник {x['src']}")
    elif P['sources'][x['src']]['rights'] == 'excerpt_only' and len([l for l in x['text'] if l]) > 4: err.append(f"{x.get('id')}: у охраняемого текста больше 4 строк")
for x in T['date']:
    if len({x['answer'].lower(), *[w.lower() for w in x['ws']]}) != 4 or len({x['year'], *x['years']}) != 4: err.append(f"дата · {x['id']}: повторы")
    if x['year'] != P['sources'][x['src']]['year']: err.append(f"дата · {x['id']}: год {x['year']} не совпадает с источником")
for x in T['trope']:
    if x['trope'] not in T['tropes']: err.append(f"троп · {x['id']}")
# 4. листы
ID = {x['id']: x for k in ('fix', 'rare', 'date', 'trope', 'meter') for x in T[k]}
for s in T['sheet']:
    for k, ex in (('fix', 'fixx'), ('rare', 'rarex'), ('date', 'datex'), ('trope', 'tropex')):
        a = [ID[i]['answer'].lower() for i in s[k]]
        if len(set(a)) != len(a) or set(a) & {w.lower() for w in s[ex]}: err.append(f"лист {s['id']}: в списке {k} повторы")
    if {ID[i]['trope'] for i in s['trope']} != set(T['tropes']): err.append(f"лист {s['id']}: не все шесть тропов")
    if len({ID[i]['meter'] for i in s['meter']}) < 4: err.append(f"лист {s['id']}: размеры повторяются")
# 5. дословность
cmp = None
if arg('--texts'):
    n = lambda s: re.sub(r'[^а-я]', '', s.lower().replace('ё', 'е').replace(ACC, '')).replace('разс', 'расс')
    big = n(' '.join(open(f, encoding='utf-8').read() for f in glob.glob(arg('--texts') + '/*.txt'))); cmp = [0, []]
    for k, x in items:
        for l in x['text']:
            if not l: continue
            if n(l) in big: cmp[0] += 1
            elif P['sources'][x['src']]['check'] == 'sheet610': cmp[1].append((x['id'], l))
            else: err.append(f"дословность · {x.get('id')}: «{l}» нет в выверенном тексте")
    for k, ls in [('продолжение ' + x['id'], x['next'] + [l for o in x['bad'] for l in o['text']]) for x in T['prod']] + [('переводчики ' + x['id'], [l for t in x['texts'] for l in t['text']]) for x in T['tri']] + [('черновик ' + x['id'], x['a'] + x['b']) for x in T['chern']] + [('шифр ' + x['id'], x['text']) for x in T['shifr']]:
        for l in ls:
            if n(l) in big: cmp[0] += 1
            else: err.append(f'дословность · {k}: «{l}» нет в выверенном тексте')

# 6. остальные механики
for p in P['poems']:
    if p.get('parts') and sum(p['parts']) != len([l for l in p['text'] if l]): err.append(f"{p['id']}: части {sum(p['parts'])}, а строк {len([l for l in p['text'] if l])}")
low = lambda s: plain(s).lower(); opts = lambda k, x, a: len({low(w) for w in a}) == len(a) or err.append(f"{k} · {x['id']}: варианты повторяются")
for x in T['telegraf']:
    opts('телеграф', x, [x['answer'], x['bad'], *x['ws']]); l = x['text'][x['line']]
    if not re.search(r'(?<![А-Яа-яЁё])' + x['answer'] + r'(?![А-Яа-яЁё])', l): err.append(f"телеграф · {x['id']}: слова «{x['answer']}» нет в строке")
for x in T['who']:
    opts('герой', x, [x['answer'], *x['ws']]); t = ' '.join(x['text']).lower(); st = low(x['answer'])[:4]
    if st in t and not x.get('hide'): err.append(f"герой · {x['id']}: ответ виден в тексте")
    if x.get('hide') and not re.search(low(x['hide']), t): err.append(f"герой · {x['id']}: нечего закрывать")
def best(q4):
    """Каким размером и с каким числом стоп читается вся строфа."""
    return {(m, tuple(f)) for m in CELL for f in ([a, b] for a in range(2, 7) for b in range(2, a + 1)) if all(fits(q, m, f[i % 2])[0] for i, q in enumerate(q4)) or all(fits(q, m, f[1 - i % 2])[0] for i, q in enumerate(q4))}
pr = []
for x in T['prod']:
    a = best([pattern(l) for l in x['stress']]); b = best([pattern(l) for l in x['next_s']])
    if not a & b: err.append(f"продолжение · {x['id']}: верная строфа идёт другим шагом")
    if len(x['bad']) != 3: err.append(f"продолжение · {x['id']}: нужно три неверных строфы")
    for o in x['bad']:
        if o['src'] == x['src']: err.append(f"продолжение · {x['id']}: неверная строфа из того же стихотворения")
        g = best([pattern(l) for l in o['stress']]); same = bool(a & g)
        if ('Шаг тот же' in o['why'] or 'Шаг такой же' in o['why']) != same: err.append(f"продолжение · {x['id']}: «{o['text'][0]}» шаг {'тот же' if same else 'другой'}, а в пояснении иначе: {o['why']}")
        pr.append((x['id'], x['text'][0], o['text'][0], 'тот же' if same else 'другой', o['why']))
table['prod'] = pr
def rscheme(st):
    k = [rhyme(l) for l in st]; m = {}; return ''.join(m.setdefault(a, 'ABCDE'[len(m)]) for a in k)
for x in T['strofa']:
    r = rscheme(x['stress'])
    if r != x['rs']: err.append(f"строфа · {x['id']}: рифмовка {r}, заявлено {x['rs']} {[rhyme(l) for l in x['stress']]}")
for x in T['tri']: opts('переводчики', x, [x['a'], *x['w']])
for x in T['hokku']:
    n = [sum(c in VOW for c in l.lower()) for l in x['h']]; opts('хокку', x, [x['a'], *x['w']])
    if n != [5, 7, 5]: err.append(f"хокку · {x['id']}: слогов {n}, нужно 5, 7, 5")
zv = []
for x in T['zvuk']:
    t = ' '.join(x['text']).lower(); n = {c: t.count(c) for c in [x['a'], *x['w']]}; zv.append((x['id'], x['text'][0], n))
    if n[x['a']] < 3 or any(n[x['a']] < 2 * n[c] for c in x['w']): err.append(f"звук · {x['id']}: {n}, звук «{x['a']}» должен звучать вдвое чаще остальных")
table['zvuk'] = zv
for x in T['kuski']:
    if ''.join(p for p, _ in x['p']) != low(x['answer']): err.append(f"осколки · {x['id']}: {''.join(p for p, _ in x['p'])} вместо {x['answer']}")
    for p, w in x['p']:
        if p not in w: err.append(f"осколки · {x['id']}: «{p}» нет в слове «{w}»")
for x in T['limerik']:
    opts('лимерик', x, [x['a'], *[w for w, _ in x['ws']]])
    for i, (l, f) in enumerate(zip(x['stress'], (3, 3, 2, 2, 3))):
        q = pattern(l); r = fits(q, 'anapest', f) if q else (0, 'нет схемы')
        if not r[0]: err.append(f"лимерик · {x['id']}: «{x['text'][i]}» [{q}] {r[1]}")
    if rscheme(x['stress']) != 'AABBA': err.append(f"лимерик · {x['id']}: рифмовка {rscheme(x['stress'])}")
    if not re.search(x['a'] + r'[.,]?$', x['text'][0]): err.append(f"лимерик · {x['id']}: ответ не в конце первой строки")

CH = {'wikisource': 'Викитека', 'own': 'сочинено'}
yes = lambda b: '✓' if b else '✗'
if arg('--report'):
    L = ['# «Златая цепь»: отчёт валидатора', '', f'**Ошибок: {len(err)}.** Строк в стихотворениях с размером: {total}, строк в «Лапой по бочонку»: {len(uniq)}, строк в «Починке»: {len(fx)}, редких слов: {len(T["rare"])}.', '']
    L += [f'- {e}' for e in err] + [f'- Предупреждение: {w}' for w in warn]
    L += ['', '## Как считается размер', '', 'Каждый слог получает знак: `1` ударный, `0` безударный, `?` односложное слово. Строка подходит, если удар многосложного слова ни разу не попал на слабое место, последний удар есть, а слогов ровно столько, сколько нужно. Пропуск удара внутри строки разрешён: так устроен русский стих. Такие строки посчитаны отдельно. Две обычные вольности трёхсложных размеров тоже разрешены: лёгкий удар двусложного местоимения («его», «тебя», знак `+`) и удар на первом слоге анапеста («В тайне смеха»).', '', f'Строк с пропущенным ударом в стихотворениях: {missed} из {total}.', '', '## Где я поправил программу ударений', '', 'Ударения ставила независимая программа silero-stress, а не я. Ошибки и старинные ударения:', '', '| Слово | Ударение | Причина |', '|---|---|---|']
    L += [f"| {o['word']} | {o['stress']} | {o['why']} |" for o in P['overrides']]
    L += ['', '## Починка строки: матрица', '', 'Р — рифма держится, Ш — размер держится.', '', '| № | Рифма к слову | Верно | Ломает только рифму | Ломает только размер | Ломает только смысл |', '|---|---|---|---|---|---|']
    c = lambda t: f'{t[0]} (Р{yes(t[1])} Ш{yes(t[2])})'
    L += [f"| {i} | {p} | {c(d['answer'])} | {c(d['rhyme'])} | {c(d['metre'])} | {c(d['sense'])} |" for i, p, d in fx]
    L += ['', 'Рифму, размер, часть речи и длину проверяет программа. Что вариант нарушает смысл, программа проверить не может, это решал я.', '', '## Лапой по бочонку', '', 'Каждая строка проверена на все пять размеров от 2 до 6 стоп и подходит ровно к одному.', '', '| Строка | Схема | Размер | Пропущено ударов |', '|---|---|---|---|']
    L += [f'| {l} | `{q}` | {", ".join(NAME[a]+" "+str(b) for a, b in g)} | {ms} |' for i, l, q, g, ok, ms in uniq]
    L += ['', '## Редкое слово: чем плохи лишние слова', '', '| Ответ | Лишнее | Что ломает |', '|---|---|---|'] + [f'| {a} | {w} | {y} |' for i, a, w, y in rr]
    L += ['', '## Кто продолжит: чем плохи чужие строфы', '', '| Начало | Чужая строфа | Шаг | Пояснение для Саши |', '|---|---|---|---|'] + [f'| {a} | {b} | {c_} | {d} |' for _, a, b, c_, d in pr]
    L += ['', '## Шуршат камыши: счёт букв', ''] + [f"- «{a}»: " + ', '.join(f'{k} — {v}' for k, v in n_.items()) for _, a, n_ in zv]
    L += ['', '## Где размер не проверяется', ''] + [f'- {a}: {b}' for a, b in free]
    L += ['', '## Стихотворения построчно', '', '| Строка | Схема | Итог |', '|---|---|---|'] + [f"| {a} | `{q}` | {'✓' if ok else '✗ ' + why}{' (пропуск удара)' if ms else ''} |" for t, a, q, ok, why, ms in rows]
    L += ['', '## Источники и права', '', '| Автор | Название | Год | Права | Сверка | Адрес |', '|---|---|---|---|---|---|'] + [f"| {s['author']} | {s['title']} | {s['year']}{' (' + s['year_note'] + ')' if s.get('year_note') else ''} | {s['rights']} | {CH.get(s['check'], 'только лист 610')} | [ссылка](<{s['source_url']}>) |" for s in P['sources'].values()]
    if cmp: L += ['', f'Дословно совпало с выверенными текстами: {cmp[0]} строк. Только по фотографии листа 610, без второго источника: {len(cmp[1])} строк.']
    open(arg('--report'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print('\n'.join(err) or 'Ошибок нет'); print(f'Ошибок: {len(err)}; строк {total}, с пропуском удара {missed}', '; дословно', cmp and (cmp[0], len(cmp[1])))
sys.exit(1 if err else 0)
