let dataAtual = new Date();
let mesExibido = dataAtual.getMonth();
let anoExibido = dataAtual.getFullYear();

const nomesDiasSemana = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

// Dicionário com data e nome dos feriados fixos
const feriadosFixosNomes = {
  "01-01": "Confraternização Universal",
  "04-21": "Tiradentes",
  "05-01": "Dia do Trabalho",
  "07-28": "Adesão do Maranhão à Independência",
  "09-07": "Independência do Brasil",
  "09-08": "Aniversário de São Luís",
  "10-12": "Nossa Senhora Aparecida",
  "11-02": "Finados",
  "11-15": "Proclamação da República",
  "11-20": "Dia da Consciência Negra",
  "12-08": "Nossa Senhora da Conceição",
  "12-25": "Natal"
};

// Retorna um dicionário com data e nome dos feriados móveis do ano
function obterFeriadosMoveisNomes(ano) {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mesPascoa = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const diaPascoa = ((h + l - 7 * m + 114) % 31) + 1;
  const pascoa = new Date(ano, mesPascoa, diaPascoa);

  function deslocarDias(dataBase, dias) {
    const nova = new Date(dataBase);
    nova.setDate(nova.getDate() + dias);
    return `${String(nova.getMonth() + 1).padStart(2, '0')}-${String(nova.getDate()).padStart(2, '0')}`;
  }

  return {
    [deslocarDias(pascoa, -48)]: "Segunda-feira de Carnaval",
    [deslocarDias(pascoa, -47)]: "Terça-feira de Carnaval",
    [deslocarDias(pascoa, -2)]: "Sexta-feira Santa",
    [deslocarDias(pascoa, 0)]: "Domingo de Páscoa",
    [deslocarDias(pascoa, 60)]: "Corpus Christi"
  };
}

let regrasAnuais = JSON.parse(localStorage.getItem("minhas_regras_anuais_v1")) || {};

function criarHorariosPadrao() {
  const padrao = {};
  for (let i = 0; i <= 6; i++) {
    padrao[i] = { entrada: "08:00", saidaIntervalo: "12:00", voltaIntervalo: "13:00", saida: "17:00" };
  }
  return padrao;
}

let horariosPorDia = JSON.parse(localStorage.getItem("meus_horarios_semana_v1")) || criarHorariosPadrao();
let configAlarme = JSON.parse(localStorage.getItem("minha_config_alarme_v1")) || { alarmeAtivo: true, silenciarFolga: true };
let diaPontoSelecionado = dataAtual.getDay();

function mudarAba(aba) {
  document.getElementById("tela-calendario").classList.toggle("oculto", aba !== "calendario");
  document.getElementById("tela-ponto").classList.toggle("oculto", aba !== "ponto");
  document.getElementById("tab-calendario").classList.toggle("active", aba === "calendario");
  document.getElementById("tab-ponto").classList.toggle("active", aba === "ponto");
}

let excecoesDias = JSON.parse(localStorage.getItem("minhas_excecoes_dias_v1")) || {};

function salvarDados() {
  localStorage.setItem("minhas_regras_anuais_v1", JSON.stringify(regrasAnuais));
  localStorage.setItem("minhas_excecoes_dias_v1", JSON.stringify(excecoesDias));
}

function formatarChaveData(ano, mes, dia) {
  return `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

function obterNomeFeriado(ano, mes, dia) {
  const mesDia = formatarChaveData(ano, mes, dia).slice(5);
  if (feriadosFixosNomes[mesDia]) return feriadosFixosNomes[mesDia];
  const moveis = obterFeriadosMoveisNomes(ano);
  if (moveis[mesDia]) return moveis[mesDia];
  return null;
}

function obterStatusDia(ano, mes, dia, diaSemana) {
  const chaveData = formatarChaveData(ano, mes, dia);
  if (excecoesDias[chaveData]) return excecoesDias[chaveData];

  const chaveRegra = `${ano}-${diaSemana}`;
  if (regrasAnuais[chaveRegra]) return regrasAnuais[chaveRegra];

  if (obterNomeFeriado(ano, mes, dia)) return "feriado";
  if (diaSemana === 0 || diaSemana === 6) return "fim-semana";
  return "util";
}

function proximoCiclo(statusAtual) {
  if (statusAtual === "util" || statusAtual === "fim-semana") return "folga";
  if (statusAtual === "folga") return "feriado";
  return "util";
}

function alterarDiaUnico(ano, mes, dia, diaSemana) {
  const chaveData = formatarChaveData(ano, mes, dia);
  const statusAtual = obterStatusDia(ano, mes, dia, diaSemana);
  excecoesDias[chaveData] = proximoCiclo(statusAtual);
  salvarDados();
  renderizarCalendario();
}

function alterarAnoInteiro(ano, mes, dia, diaSemana) {
  const chaveRegra = `${ano}-${diaSemana}`;
  const statusAtual = obterStatusDia(ano, mes, dia, diaSemana);
  regrasAnuais[chaveRegra] = proximoCiclo(statusAtual);

  // Limpa exceções daquele dia da semana no ano para aplicar a regra geral
  Object.keys(excecoesDias).forEach(k => {
    const [a, m, d] = k.split("-").map(Number);
    if (a === ano && new Date(a, m - 1, d).getDay() === diaSemana) {
      delete excecoesDias[k];
    }
  });

  if ("vibrate" in navigator) navigator.vibrate(60);
  salvarDados();
  renderizarCalendario();
}

function renderizarCalendario() {
  const grid = document.getElementById("calendario");
  const listaFeriadosEl = document.getElementById("lista-feriados-mes");
  grid.innerHTML = "";
  listaFeriadosEl.innerHTML = "";

  document.getElementById("mes-ano").textContent = new Date(anoExibido, mesExibido).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });

  const primeiroDiaSemana = new Date(anoExibido, mesExibido, 1).getDay();
  const totalDiasMes = new Date(anoExibido, mesExibido + 1, 0).getDate();
  let contUteis = 0, contFolgas = 0, contFeriados = 0;

  for (let i = 0; i < primeiroDiaSemana; i++) {
    const vazio = document.createElement("div");
    vazio.className = "dia vazio";
    grid.appendChild(vazio);
  }

  for (let dia = 1; dia <= totalDiasMes; dia++) {
    const diaSemana = new Date(anoExibido, mesExibido, dia).getDay();
    const status = obterStatusDia(anoExibido, mesExibido, dia, diaSemana);
    const nomeFeriado = obterNomeFeriado(anoExibido, mesExibido, dia);

    if (status === "util") contUteis++;
    if (status === "folga") contFolgas++;
    if (status === "feriado") contFeriados++;

    // Se existir um feriado oficial neste dia, adiciona na lista abaixo do calendário
    if (nomeFeriado) {
      const tag = document.createElement("div");
      tag.className = "feriado-tag";
      const diaFormatado = String(dia).padStart(2, '0');
      const mesFormatado = String(mesExibido + 1).padStart(2, '0');
      tag.innerHTML = `<span>🚩</span><div><strong>${diaFormatado}/${mesFormatado}</strong> — ${nomeFeriado}</div>`;
      listaFeriadosEl.appendChild(tag);
    }

    const celula = document.createElement("div");
    celula.className = `dia ${status}`;
    celula.textContent = dia;
    if (dia === dataAtual.getDate() && mesExibido === dataAtual.getMonth() && anoExibido === dataAtual.getFullYear()) {
      celula.classList.add("hoje");
    }
    const chaveData = formatarChaveData(anoExibido, mesExibido, dia);
if (excecoesDias[chaveData]) celula.classList.add("excecao");

let timerToque = null;
let segurou = false;

celula.onpointerdown = () => {
  segurou = false;
  timerToque = setTimeout(() => {
    segurou = true;
    alterarAnoInteiro(anoExibido, mesExibido, dia, diaSemana);
  }, 500);
};
celula.onpointerup = () => {
  clearTimeout(timerToque);
  if (!segurou) alterarDiaUnico(anoExibido, mesExibido, dia, diaSemana);
};
celula.onpointerleave = () => clearTimeout(timerToque);
  }

  document.getElementById("cont-uteis").textContent = contUteis;
  document.getElementById("cont-folgas").textContent = contFolgas;
  document.getElementById("cont-feriados").textContent = contFeriados;
}

function mudarMes(direcao) {
  mesExibido += direcao;
  if (mesExibido < 0) { mesExibido = 11; anoExibido--; }
  else if (mesExibido > 11) { mesExibido = 0; anoExibido++; }
  renderizarCalendario();
}

function irParaHoje() {
  mesExibido = dataAtual.getMonth();
  anoExibido = dataAtual.getFullYear();
  renderizarCalendario();
}

function resetarAlteracoes() {
  if (confirm("Deseja apagar todas as marcações (dias avulsos e ano) e voltar ao padrão?")) {
    regrasAnuais = {};
    excecoesDias = {};
    salvarDados();
    renderizarCalendario();
  }
}

function exportarBackup() {
  const dados = { regrasAnuais, excecoesDias, horariosPorDia, configAlarme };
  const codigo = btoa(encodeURIComponent(JSON.stringify(dados)));
  navigator.clipboard.writeText(codigo).then(() => {
    alert("Backup copiado! Cole esse código no seu WhatsApp ou Bloco de Notas para guardar.");
  }).catch(() => {
    prompt("Copie o código abaixo para guardar seu backup:", codigo);
  });
}

function importarBackup() {
  const codigo = prompt("Cole aqui o código de backup que você guardou:");
  if (!codigo) return;
  try {
    const dados = JSON.parse(decodeURIComponent(atob(codigo.trim())));
    if (dados.regrasAnuais) regrasAnuais = dados.regrasAnuais;
    if (dados.excecoesDias) excecoesDias = dados.excecoesDias;
    if (dados.horariosPorDia) horariosPorDia = dados.horariosPorDia;
    if (dados.configAlarme) configAlarme = dados.configAlarme;
    salvarDados();
    localStorage.setItem("meus_horarios_semana_v1", JSON.stringify(horariosPorDia));
    localStorage.setItem("minha_config_alarme_v1", JSON.stringify(configAlarme));
    renderizarCalendario();
    selecionarDiaPonto(diaPontoSelecionado);
    carregarConfigGeralAlarme();
    alert("Backup restaurado com sucesso!");
  } catch (e) {
    alert("Código inválido. Verifique se copiou o texto completo.");
  }
}

function selecionarDiaPonto(diaSemana) {
  diaPontoSelecionado = diaSemana;
  document.querySelectorAll(".btn-dia-ponto").forEach(btn => {
    btn.classList.toggle("ativo", Number(btn.getAttribute("data-dia")) === diaSemana);
  });
  const h = horariosPorDia[diaSemana];
  document.getElementById("hora-entrada").value = h.entrada || "";
  document.getElementById("hora-saida-intervalo").value = h.saidaIntervalo || "";
  document.getElementById("hora-volta-intervalo").value = h.voltaIntervalo || "";
  document.getElementById("hora-saida").value = h.saida || "";
}

function salvarHorariosPonto() {
  horariosPorDia[diaPontoSelecionado] = {
    entrada: document.getElementById("hora-entrada").value,
    saidaIntervalo: document.getElementById("hora-saida-intervalo").value,
    voltaIntervalo: document.getElementById("hora-volta-intervalo").value,
    saida: document.getElementById("hora-saida").value
  };
  localStorage.setItem("meus_horarios_semana_v1", JSON.stringify(horariosPorDia));
}

function copiarParaTodosOsDias() {
  const nomeDia = nomesDiasSemana[diaPontoSelecionado];
  if (confirm(`Deseja copiar os horários de ${nomeDia} para TODOS os outros dias da semana?`)) {
    const atual = horariosPorDia[diaPontoSelecionado];
    for (let i = 0; i <= 6; i++) horariosPorDia[i] = { ...atual };
    localStorage.setItem("meus_horarios_semana_v1", JSON.stringify(horariosPorDia));
    alert("Horários copiados com sucesso!");
  }
}

function carregarConfigGeralAlarme() {
  document.getElementById("alarme-ativo").checked = configAlarme.alarmeAtivo;
  document.getElementById("silenciar-folga").checked = configAlarme.silenciarFolga;
}

function salvarConfigGeralAlarme() {
  configAlarme = {
    alarmeAtivo: document.getElementById("alarme-ativo").checked,
    silenciarFolga: document.getElementById("silenciar-folga").checked
  };
  localStorage.setItem("minha_config_alarme_v1", JSON.stringify(configAlarme));
}

let intervaloSom = null;
let audioCtx = null;

function emitirBipeEVibracao() {
  if ("vibrate" in navigator) navigator.vibrate([400, 150, 400]);
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(880, audioCtx.currentTime);
  osc.frequency.setValueAtTime(1100, audioCtx.currentTime + 0.15);
  gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + 0.4);
}

function tocarAlarme(mensagem) {
  document.getElementById("modal-titulo").textContent = mensagem;
  document.getElementById("modal-alarme").classList.remove("oculto");
  emitirBipeEVibracao();
  if (intervaloSom) clearInterval(intervaloSom);
  intervaloSom = setInterval(emitirBipeEVibracao, 1200);
}

function pararAlarme() {
  document.getElementById("modal-alarme").classList.add("oculto");
  if (intervaloSom) { clearInterval(intervaloSom); intervaloSom = null; }
  if ("vibrate" in navigator) navigator.vibrate(0);
}

let ultimoMinutoTocado = "";

function atualizarRelogioEVerificarAlarme() {
  const agora = new Date();
  const diaHoje = agora.getDay();
  const hh = String(agora.getHours()).padStart(2, '0');
  const mm = String(agora.getMinutes()).padStart(2, '0');
  const ss = String(agora.getSeconds()).padStart(2, '0');
  const horaMinuto = `${hh}:${mm}`;

  document.getElementById("dia-hoje-label").textContent = `Hoje • ${nomesDiasSemana[diaHoje]}`;
  document.getElementById("relogio-vivo").textContent = `${hh}:${mm}:${ss}`;

  const statusHoje = obterStatusDia(agora.getFullYear(), agora.getMonth(), agora.getDate(), diaHoje);
  const ehDiaDescanso = (statusHoje === "folga" || statusHoje === "feriado");

  const infoEl = document.getElementById("proximo-ponto-info");
  if (ehDiaDescanso && configAlarme.silenciarFolga) {
    infoEl.textContent = `Hoje é ${statusHoje.toUpperCase()} — Alarmes silenciados`;
    infoEl.style.color = "#94a3b8";
  } else {
    const hHoje = horariosPorDia[diaHoje];
    infoEl.textContent = `Escala de hoje: ${hHoje.entrada || "--:--"} às ${hHoje.saida || "--:--"}`;
    infoEl.style.color = "#34d399";
  }

  if (configAlarme.alarmeAtivo && ss === "00" && ultimoMinutoTocado !== horaMinuto) {
    if (ehDiaDescanso && configAlarme.silenciarFolga) return;
    const hHoje = horariosPorDia[diaHoje];
    if (horaMinuto === hHoje.entrada) { ultimoMinutoTocado = horaMinuto; tocarAlarme("🟢 Início do Expediente!"); }
    else if (horaMinuto === hHoje.saidaIntervalo) { ultimoMinutoTocado = horaMinuto; tocarAlarme("🍽️ Hora do Intervalo!"); }
    else if (horaMinuto === hHoje.voltaIntervalo) { ultimoMinutoTocado = horaMinuto; tocarAlarme("🔄 Volta do Intervalo!"); }
    else if (horaMinuto === hHoje.saida) { ultimoMinutoTocado = horaMinuto; tocarAlarme("🏁 Fim do Expediente!"); }
  }
}

renderizarCalendario();
selecionarDiaPonto(diaPontoSelecionado);
carregarConfigGeralAlarme();
setInterval(atualizarRelogioEVerificarAlarme, 1000);
atualizarRelogioEVerificarAlarme();