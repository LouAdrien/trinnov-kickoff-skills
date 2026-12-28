"""QR code en SVG, sans installation. Octets, correction moyenne (M), jusqu'à 213 caractères."""

# version : (octets de correction par bloc, tailles des blocs de données)
BLOCS = {1: (10, [16]), 2: (16, [28]), 3: (26, [44]), 4: (18, [32] * 2), 5: (24, [43] * 2), 6: (16, [27] * 4),
         7: (18, [31] * 4), 8: (22, [38] * 2 + [39] * 2), 9: (22, [36] * 3 + [37] * 2), 10: (26, [43] * 4 + [44])}
ALIGNEMENT = {1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50]}
MASQUES = [lambda l, c: (l + c) % 2 == 0, lambda l, c: l % 2 == 0, lambda l, c: c % 3 == 0, lambda l, c: (l + c) % 3 == 0,
           lambda l, c: (l // 2 + c // 3) % 2 == 0, lambda l, c: l * c % 2 + l * c % 3 == 0,
           lambda l, c: (l * c % 2 + l * c % 3) % 2 == 0, lambda l, c: ((l + c) % 2 + l * c % 3) % 2 == 0]

EXP, LOG = [0] * 512, [0] * 256
x = 1
for i in range(255):
    EXP[i], LOG[x] = x, i
    x = x << 1 ^ (0x11D if x & 0x80 else 0)
for i in range(255, 512):
    EXP[i] = EXP[i - 255]


def correction(donnees, n):
    poly = [1]
    for i in range(n):
        suivant = poly + [0]
        for j, p in enumerate(poly):
            if p:
                suivant[j + 1] ^= EXP[LOG[p] + i]
        poly = suivant
    reste = list(donnees) + [0] * n
    for i in range(len(donnees)):
        if reste[i]:
            f = LOG[reste[i]]
            for j, p in enumerate(poly):
                if p:
                    reste[i + j] ^= EXP[LOG[p] + f]
    return reste[-n:]


def bch(valeur, decalage, generateur):
    r = valeur << decalage
    while r.bit_length() > decalage:
        r ^= generateur << (r.bit_length() - decalage - 1)
    return valeur << decalage | r


def matrice(texte):
    octets = texte.encode("utf-8")
    for v, (nec, blocs) in BLOCS.items():
        entete = 4 + (16 if v >= 10 else 8)
        if entete + 8 * len(octets) <= 8 * sum(blocs):
            break
    else:
        raise ValueError("Lien trop long pour le QR code (213 caractères au plus).")
    capacite = 8 * sum(blocs)
    bits = "0100" + format(len(octets), f"0{entete - 4}b") + "".join(format(o, "08b") for o in octets)
    bits += "0" * min(4, capacite - len(bits))
    bits += "0" * (-len(bits) % 8)
    mots = [int(bits[i:i + 8], 2) for i in range(0, len(bits), 8)]
    mots += [(0xEC, 0x11)[i % 2] for i in range(capacite // 8 - len(mots))]
    donnees, corrections, debut = [], [], 0
    for t in blocs:
        donnees.append(mots[debut:debut + t])
        corrections.append(correction(donnees[-1], nec))
        debut += t
    suite = [b[i] for i in range(max(blocs)) for b in donnees if i < len(b)] + [c[i] for i in range(nec) for c in corrections]
    flux = "".join(format(m, "08b") for m in suite)

    n = 17 + 4 * v
    m = [[None] * n for _ in range(n)]
    for l0, c0 in ((0, 0), (0, n - 7), (n - 7, 0)):
        for l in range(-1, 8):
            for c in range(-1, 8):
                if 0 <= l0 + l < n and 0 <= c0 + c < n:
                    m[l0 + l][c0 + c] = 0 <= l <= 6 and 0 <= c <= 6 and (l in (0, 6) or c in (0, 6) or (2 <= l <= 4 and 2 <= c <= 4))
    for l0 in ALIGNEMENT[v]:
        for c0 in ALIGNEMENT[v]:
            if m[l0][c0] is None:
                for l in range(-2, 3):
                    for c in range(-2, 3):
                        m[l0 + l][c0 + c] = max(abs(l), abs(c)) != 1
    for i in range(8, n - 8):
        m[6][i] = m[i][6] = i % 2 == 0
    m[n - 8][8] = True
    format_a = [(8, i) for i in range(6)] + [(8, 7), (8, 8), (7, 8)] + [(5 - i, 8) for i in range(6)]
    format_b = [(n - 1 - i, 8) for i in range(7)] + [(8, n - 8 + i) for i in range(8)]
    for l, c in format_a + format_b:
        m[l][c] = False
    if v >= 7:
        info = bch(v, 12, 0x1F25)
        for i in range(18):
            m[i // 3][n - 11 + i % 3] = m[n - 11 + i % 3][i // 3] = bool(info >> i & 1)
    libres, montee, c = [], True, n - 1
    while c > 0:
        if c == 6:
            c -= 1
        for l in (range(n - 1, -1, -1) if montee else range(n)):
            for cc in (c, c - 1):
                if m[l][cc] is None:
                    libres.append((l, cc))
        montee, c = not montee, c - 2

    def appliquer(k):
        q = [ligne[:] for ligne in m]
        for i, (l, c) in enumerate(libres):
            q[l][c] = (i < len(flux) and flux[i] == "1") ^ MASQUES[k](l, c)
        code = format(bch(k, 10, 0x537) ^ 0x5412, "015b")   # niveau M = 00
        for i in range(15):
            for l, c in (format_a[i], format_b[i]):
                q[l][c] = code[i] == "1"
        q[n - 8][8] = True
        return q

    def penalite(q):
        total = 0
        for lignes in (q, list(zip(*q))):
            for ligne in lignes:
                s = "".join("1" if b else "0" for b in ligne)
                suite = 1
                for i in range(1, n + 1):
                    if i < n and s[i] == s[i - 1]:
                        suite += 1
                    else:
                        total += suite - 2 if suite >= 5 else 0
                        suite = 1
                total += 40 * (s.count("10111010000") + s.count("00001011101"))
        total += 3 * sum(q[l][c] == q[l + 1][c] == q[l][c + 1] == q[l + 1][c + 1] for l in range(n - 1) for c in range(n - 1))
        return total + 10 * int(abs(sum(map(sum, q)) * 100 / n / n - 50) // 5)

    return min((appliquer(k) for k in range(8)), key=penalite)


def svg(texte, taille=220):
    q = matrice(texte)
    n = len(q) + 8
    traces = "".join(f"M{c + 4} {l + 4}h1v1h-1z" for l, ligne in enumerate(q) for c, b in enumerate(ligne) if b)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}" width="{taille}" height="{taille}" role="img" '
            f'aria-label="QR code" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h{n}v{n}H0z"/><path fill="#000" d="{traces}"/></svg>')
