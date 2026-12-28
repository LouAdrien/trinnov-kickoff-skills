# Installer Node, s'il manque

Node fait tourner l'app sur l'ordinateur. Il s'installe dans le dossier personnel, **sans mot de passe administrateur**, et ne change rien d'autre. Fais-le toi-même : le binôme n'a qu'à dire oui.

**Demande d'abord :** « Il manque Node, l'outil gratuit qui fait tourner l'app. Je l'installe dans votre dossier personnel ? Environ 60 Mo, depuis nodejs.org, une minute ou deux. »

Après leur accord, lance le bloc de leur système, tel quel. Il télécharge la version officielle, vérifie que le fichier est intact, l'installe et affiche `v26.15.1`.

## Mac

```bash
set -e
V=v26.15.1; D="$HOME/.kickoff-node"
case "$(uname -m)" in
  arm64) A=arm64; S=61736b6519adcc3142aba5a7cffe0763cd750f96b58a27ea4c95f109d9fe6515 ;;
  *) A=x64; S=e03baed9ebdf74d98987bff133984d3546458ace517fe6669c6e995ff0c61a32 ;;
esac
mkdir -p "$D"
curl -fsSL "https://nodejs.org/dist/$V/node-$V-darwin-$A.tar.gz" -o "$D/node.tar.gz"
echo "$S  $D/node.tar.gz" | shasum -a 256 -c -
tar -xzf "$D/node.tar.gz" -C "$D" --strip-components 1
rm "$D/node.tar.gz"
"$D/bin/node" -v
```

Node est ensuite ici : `$HOME/.kickoff-node/bin/node`.

## Windows (PowerShell)

```powershell
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
$v = 'v26.15.1'; $d = "$env:LOCALAPPDATA\kickoff-node"
if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { $a = 'arm64'; $s = '41319cc1ed09ff2ec785fcc23343867d03e9479c5ebed3546a7fa50fb220729a' }
else { $a = 'x64'; $s = 'd2547f11d5f9b9d227c73ae32ce7c47ea9acfdf1fe77421268909c5e0c37de1e' }
New-Item -ItemType Directory -Force $d | Out-Null
Invoke-WebRequest "https://nodejs.org/dist/$v/node-$v-win-$a.zip" -OutFile "$d\node.zip" -UseBasicParsing
if ((Get-FileHash "$d\node.zip" -Algorithm SHA256).Hash -ne $s) { throw 'Fichier abîmé : relancer.' }
& "$env:SystemRoot\System32\tar.exe" -xf "$d\node.zip" -C $d --strip-components 1
Remove-Item "$d\node.zip"
& "$d\node.exe" -v
```

Node est ensuite ici : `$env:LOCALAPPDATA\kickoff-node\node.exe`.

## Si ça ne marche pas

- **Téléchargement coupé ou fichier abîmé :** relance le bloc une fois.
- **Bloqué par l'entreprise** (téléchargement ou programme refusé) : ne contourne rien. Propose l'installateur de https://nodejs.org, que la personne ouvre elle-même. S'il demande un mot de passe administrateur, continuez sur l'ordinateur d'un autre membre du binôme, ou passez à Lovable ou à un artefact avec le même sujet. Propose une remontée « accès manquant ».
- **Pour l'enlever après le kickoff :** supprimer le dossier `kickoff-node`.
