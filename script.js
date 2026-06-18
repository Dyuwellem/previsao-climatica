const API_KEY = "b175be00f81c5664b54a38e13d9f737c";

const inputCidade = document.getElementById("input-cidade");
const btnBuscar = document.getElementById("btn-buscar");
const cidadeNome = document.getElementById("cidade-nome");
const dataHoraEl = document.getElementById("data-hora");
const tempPrincipal = document.getElementById("temp-principal");
const iconePrincipal = document.getElementById("icone-principal");
const descricaoTempo = document.getElementById("descricao-tempo");
const sensacaoEl = document.getElementById("sensacao-valor");
const umidadeEl = document.getElementById("umidade-valor");
const ventoEl = document.getElementById("vento-valor");

const previsaoContainer = document.getElementById("previsao-container");

const iconMap = {
  "01d": "fa-sun",
  "01n": "fa-moon",
  "02d": "fa-cloud-sun",
  "02n": "fa-cloud-moon",
  "03d": "fa-cloud",
  "03n": "fa-cloud",
  "04d": "fa-cloud",
  "04n": "fa-cloud",
  "09d": "fa-cloud-rain",
  "09n": "fa-cloud-rain",
  "10d": "fa-cloud-sun-rain",
  "10n": "fa-cloud-moon-rain",
  "11d": "fa-bolt",
  "11n": "fa-bolt",
  "13d": "fa-snowflake",
  "13n": "fa-snowflake",
  "50d": "fa-smog",
  "50n": "fa-smog",
};

const diasSemana = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];

function atualizarDataHoraLocal() {
  const agora = new Date();
  const opcoes = { weekday: "long", day: "numeric", month: "long" };
  const dataFormatada = agora.toLocaleDateString("pt-BR", opcoes);
  const diaSemana = dataFormatada.split(",")[0];
  const resto = dataFormatada.split(",").slice(1).join(",");
  dataHoraEl.textContent = `${diaSemana.charAt(0).toUpperCase() + diaSemana.slice(1)},${resto}`;
}
atualizarDataHoraLocal();

async function buscarClima(cidade) {
  if (!cidade.trim()) {
    descricaoTempo.textContent = "Digite uma cidade";
    return;
  }

  descricaoTempo.textContent = "⏳ Buscando...";
  tempPrincipal.textContent = "--°C";

  try {
    const urlAtual = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cidade)}&units=metric&lang=pt_br&appid=${API_KEY}`;
    const respAtual = await fetch(urlAtual);
    if (!respAtual.ok) {
      if (respAtual.status === 404) throw new Error("Cidade não encontrada");
      throw new Error("Erro na requisição");
    }
    const dadosAtual = await respAtual.json();

    const urlPrevisao = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(cidade)}&units=metric&lang=pt_br&appid=${API_KEY}`;
    const respPrevisao = await fetch(urlPrevisao);
    if (!respPrevisao.ok) throw new Error("Erro ao buscar previsão");
    const dadosPrevisao = await respPrevisao.json();

    const temp = Math.round(dadosAtual.main.temp);
    tempPrincipal.textContent = `${temp}°C`;
    descricaoTempo.textContent = dadosAtual.weather[0].description;

    const iconeCod = dadosAtual.weather[0].icon;
    const iconeFa = iconMap[iconeCod] || "fa-cloud";
    iconePrincipal.innerHTML = `<i class="fas ${iconeFa}"></i>`;

    sensacaoEl.textContent = `${Math.round(dadosAtual.main.feels_like)}°C`;
    umidadeEl.textContent = `${dadosAtual.main.humidity}%`;
    const ventoKmh = Math.round(dadosAtual.wind.speed * 3.6);
    ventoEl.textContent = `${ventoKmh} km/h`;

    cidadeNome.textContent = `${dadosAtual.name}, ${dadosAtual.sys.country}`;

    localStorage.setItem("ultimaCidade", cidade);

    const lista = dadosPrevisao.list;
    const diasMap = new Map();

    lista.forEach((item) => {
      const data = new Date(item.dt * 1000);
      const dia = data.getDate();
      const mes = data.getMonth();
      const ano = data.getFullYear();
      const chave = `${ano}-${mes}-${dia}`;
      if (!diasMap.has(chave)) {
        diasMap.set(chave, {
          data: item.dt,
          tempMax: item.main.temp_max,
          tempMin: item.main.temp_min,
          icone: item.weather[0].icon,
          desc: item.weather[0].description,
        });
      } else {
        const existente = diasMap.get(chave);
        if (item.main.temp_max > existente.tempMax)
          existente.tempMax = item.main.temp_max;
        if (item.main.temp_min < existente.tempMin)
          existente.tempMin = item.main.temp_min;
      }
    });

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const diasFuturos = Array.from(diasMap.values())
      .filter((item) => {
        const dataItem = new Date(item.data * 1000);
        dataItem.setHours(0, 0, 0, 0);
        return dataItem > hoje;
      })
      .sort((a, b) => a.data - b.data)
      .slice(0, 5);

    previsaoContainer.innerHTML = diasFuturos
      .map((item) => {
        const data = new Date(item.data * 1000);
        const diaSemanaAbrev = diasSemana[data.getDay()];
        const iconeFa = iconMap[item.icone] || "fa-cloud";
        const max = Math.round(item.tempMax);
        const min = Math.round(item.tempMin);
        return `
            <div class="dia-item">
              <div class="dia-nome">${diaSemanaAbrev}</div>
              <span class="dia-icone"><i class="fas ${iconeFa}"></i></span>
              <div class="dia-temp">
                <span class="max">${max}°</span>
                <span class="min">${min}°</span>
              </div>
            </div>
          `;
      })
      .join("");
  } catch (erro) {
    descricaoTempo.textContent = `❌ ${erro.message}`;
    console.error("Erro ao buscar clima:", erro);
  }
}

btnBuscar.addEventListener("click", () => {
  const cidade = inputCidade.value.trim();
  if (cidade) buscarClima(cidade);
});

inputCidade.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    btnBuscar.click();
  }
});

const cidadeSalva = localStorage.getItem("ultimaCidade") || "Vila Velha";
inputCidade.value = cidadeSalva;
buscarClima(cidadeSalva);
