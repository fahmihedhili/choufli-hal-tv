// Episodes par saison : "numéro:idVidéoYouTube"
// Pour ajouter une saison, copiez une ligne et remplacez les identifiants.
const SERIES = {
  title: "مسلسل شوفلي حل",
  seasons: [
    { name: "الموسم 1", year: "2005", list: "PLJ42SUYk3_Q8dUWcl-f1M5kf_KhwQAhNY",
      eps: "1:kvKiuIGVojI 2:zIyAAQbiOXg 3:AHqw_TLtJNI 4:R5UxjEIp3UY 5:lyaFGP34BeI 6:VEmCxeYfv5w 7:rVWki5vvLk4 8:eccGEjPn19s 9:sjHE409W8xY 10:_TN883Z2nmA 11:1zvXanf5AiI 12:w15xKNwFCFA 13:4jtIL2wdrSU 14:KDkWR0No1TE 15:OptzXmiEh0c 16:7foukXN0zlU 17:wX3L3eN2TI0 18:IJhdKckjNUo 19:WvkrU_tiCFM 20:OHIDy5UhDT4 21:Qg0vDa6jsgM 22:UmmeCU061RE 23:PhvOs3eDl4o 24:JXwSjf_k3b4 25:KWeicJcfl3Y 26:KFGSdn18TQs 27:KIgyx8dV2wU 28:BoIMVemfcTg 29:JWjc2Alhr9g 30:xQllZ-VUKFw" },
    { name: "الموسم 2", year: "2006", list: "PLJ42SUYk3_Q_2aTOKeMhkDhfR-il5S8Cn",
      eps: "1:JL8zAc5XdeY 2:iuoDysB2sDw 3:_aPDM8_-Sn0 4:Fm_V53FB-IQ 5:zTfStV7G-MI 6:Mt2icbGYQzM 7:VJg6QlgPT_8 8:NWB9-lzXKf0 9:z7Oa6DhUF1w 10:HYaFAoyUwts 11:VWzGSZ8zI38 12:tVuXQGqh1fo 13:REobPfcx1lA 14:gFaYriieCpw 15:DzpbN0fPEmg 16:Ocsb0P0sHRc 17:GpnAMXF88g0 18:FwCacpJfFf8 19:SouBruasAVM 20:-UuR6Ns-kQY 21:LcQfH9PSmno 22:hWMYHVu4wyU 23:qgo96MpgXvY 24:FbFsujZKbbk 25:j98oROhQndA 26:BR_x5TBYbf4 27:lJ4duVSP3Sg 28:nYXvrESThiE 29:BfePyfq3I9w 30:skuCtf1bu2o" },
    { name: "الموسم 3", year: "2007", list: "PLJ42SUYk3_Q8RgjOKZB9t1KJHmRDio6u3",
      eps: "1:n-mzuWgPtf0 2:bY7y22ssbdw 3:R3463avyVmw 4:wy9nKnTN_TU 5:2zp2ES5ZDQs 6:laBeOtM0T2I 7:-6EFAL1UfWo 8:-aXPQy8f_ao 9:YvfY_rx6hYc 10:A6F5Ylhihu8 11:inHFAJI1xOk 12:DI-60bGxu-w 13:z6i9k6vzudo 14:_f2ZVE2I2Jg 15:DnqWhZ98_V4 16:BgegrJQKj4U 17:9pOjGNVA0zM 18:RytUlfuFXWk 19:u6bqG2cT-AE 20:ZgkSCNDCDsc 21:fkCHl00AZt4 22:J7YeZ50ynfU 23:oXVUP6EebIY 24:PuwjmUmJ31c 25:Ob_jglTkk9Q 26:_w6YZeTN11Y 27:sY0S1RDaAh8 28:Nw6CFn_zDOg 29:hKePUajiidc 30:Zx2GB1AXFqs" },
    { name: "الموسم 4", year: "2008", list: "PLJ42SUYk3_Q_n8dmyc_2QOwiP5sN2ax6D",
      eps: "1:n5LdImIIHN8 2:enN5BsGBA-w 3:zyXyinffou8 4:5Pk6Cz-EYy8 5:JyjHrLO_Roo 6:QoeIYbT0Kc8 7:in7nycjvEHE 8:EV_BrVIYbRw 9:RBO489P3PwQ 10:QRdSBD4o6xE 11:kr71lD8Kytg 13:jpU4JUSHOVQ 14:p8Go074WQLc 15:VX1MikEuAh8 16:HyWhyG7yIJM 17:m4zstvodeD0 18:AWV3ur0rFdo 19:MBcU7h_UhZY 20:moi-CLcRlkU 21:TydwCSifb7o 22:gITDNik9ccQ 23:SDNEnLaT7fA 24:erCQDQmyCLs 25:w4fUnD6rjgs 26:8fToQmYAugc 27:nschfArygZU 28:u2vznU4a-kM 29:-NIZ4ShQPoQ 30:HyH6iH_E938" },
    { name: "الموسم 5", year: "2009", list: "PLJ42SUYk3_Q-fUq2C2-_82RcQ1-I9UPd7",
      eps: "1:OStSDotBECg 2:K7q19C5fE88 3:NuTx_B-5sjM 4:13-Hl5nJHgU 5:QpsSfDvT89Q 6:10BsQ3t_ie4 7:tvUnhTugcsw 8:KH1YIwIv6ng 9:RD4uS-eoayE 10:n3v-RsPV2RY 11:GaDMZeHRGEY 12:rrxbhieWQYo 13:7tFWsnAiiG4 14:YKUBlb7nJ7Y 15:SI6249XZnQA" }
  ]
};
SERIES.seasons.forEach(s => {
  s.episodes = s.eps.split(/\s+/).map(p => {
    const i = p.indexOf(":");
    return { n: parseInt(p.slice(0, i), 10), id: p.slice(i + 1) };
  });
});
