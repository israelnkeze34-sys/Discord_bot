const teams = [
  "Arsenal",
  "Aston Villa",
  "Atletico Madrid",
  "Barcelona",
  "Bayern Munich",
  "Benfica",
  "Borussia Dortmund",
  "Brentford",
  "Brighton & Hove Albion",
  "Chelsea",
  "Celtic",
  "Crystal Palace",
  "Everton",
  "Inter Milan",
  "Juventus",
  "Leeds United",
  "Leicester City",
  "Liverpool",
  "Manchester City",
  "Manchester United",
  "Newcastle United",
  "Nottingham Forest",
  "Paris Saint-Germain",
  "Real Madrid",
  "Roma",
  "Tottenham Hotspur",
  "West Ham United",
  "Wolverhampton Wanderers",
];

function searchTeams(query) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  return teams
    .filter((team) => team.toLocaleLowerCase().includes(normalizedQuery))
    .slice(0, 25);
}

module.exports = { searchTeams, teams };
