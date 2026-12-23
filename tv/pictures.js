// Picture files by video timestamp, then the archive in menu order. Credits are in
// VIDEO-SOURCES.md and archive.js.
const captures=Object.fromEntries(Object.entries({
 62023:'weather-report.webp',
 392183:'indy-race.webp',
 419200:'i70-construction.webp',
 468683:'am-indiana.webp',
 541656:'weather-radar.webp',
 1201761:'bob-gregory.webp',
 1866123:'taxi-promo.webp',
 2390112:'wxin-1994.webp',
 3818274:'wthr-forecast.webp',
 646185:'cowboy-bob.webp',
 1183520:'sesame-street.webp'
}).map(([id,file])=>[id,'pictures/'+file]))
const archiveImages=['eastside.jpg','iu-champions.jpg','blizzard.png','fountain-square.jpg','columbia-lands.jpg','launch-tv.jpg','his-masters-voice.jpg'].map(file=>'pictures/'+file)
