import express from "express";
import fetch from "node-fetch";

const app = express();
const PORT = process.env.PORT || 3000;
const RIOT_KEY = process.env.RIOT_API_KEY;
const REGION = "kr";

app.get("/api/winloss", async (req, res) => {
  const { summonerName } = req.query;

  if (!summonerName) {
    return res.status(400).json({ error: "No summoner name" });
  }

  // 🔴 프로덕션 키 없으면 여기서 끝 (중요)
  if (!RIOT_KEY) {
    return res.json({
      win: 0,
      loss: 0,
      note: "Riot API not connected yet"
    });
  }

  // ✅ 승인 후에만 실행되는 코드
  try {
    const summonerRes = await fetch(
      `https://${REGION}1.api.riotgames.com/lol/summoner/v4/summoners/by-name/${encodeURIComponent(summonerName)}`,
      { headers: { "X-Riot-Token": RIOT_KEY } }
    );
    const summoner = await summonerRes.json();

    const matchListRes = await fetch(
      `https://asia.api.riotgames.com/lol/match/v5/matches/by-puuid/${summoner.puuid}/ids?queue=420&count=10`,
      { headers: { "X-Riot-Token": RIOT_KEY } }
    );
    const matchIds = await matchListRes.json();

    let win = 0;
    let loss = 0;

    for (const id of matchIds) {
      const matchRes = await fetch(
        `https://asia.api.riotgames.com/lol/match/v5/matches/${id}`,
        { headers: { "X-Riot-Token": RIOT_KEY } }
      );
      const match = await matchRes.json();

      const me = match.info.participants.find(
        p => p.puuid === summoner.puuid
      );
      if (me?.win) win++;
      else loss++;
    }

    res.json({ win, loss });
  } catch (e) {
    res.status(500).json({ error: "Riot API error" });
  }
});

app.listen(PORT, () => {
  console.log("Server running");
});

