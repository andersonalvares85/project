let dataAtual = new Date();
let mesExibido = dataAtual.getMonth();
let anoExibido = dataAtual.getFullYear();

const nomesDiasSemana = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];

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

function obterFeriadosMoveisNomes(ano) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mesPascoa = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const diaPascoa = ((h + l - 7 * m + 114) % 31) + 1;
  const pascoa = new Date(ano, mesPascoa, diaPascoa);

  function deslocar(dias) {
    const nova = new Date(pascoa);
    nova.setDate(nova.getDate() + dias);
    return `${String(nova.getMonth() + 1).padStart(2, '0')}-${String(nova.getDate()).padStart(2, '0')}`;
  }

  return {
    [deslocar(-48)]: "Segunda-feira de Carnaval",
    [deslocar(-47)]: "Terça-feira de Carnaval",
    [deslocar(-2)]: "Sexta-feira Santa",
    [deslocar(0)]: "Domingo de Páscoa",
    [deslocar(60)]: "Corpus Christi"
  };
}

let regrasAnuais = JSON.parse(localStorage.getItem("minhas_regras_anuais_v1")) || {};
let excecoesDias = JSON.parse(localStorage.getItem("minhas_excecoes_dias_v1")) || {};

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
  return moveis[mesDia] || null;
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
  excecoesDias[chaveData] = proximoCiclo(obterStatusDia(ano, mes, dia, diaSemana));
  salvarDados();
  renderizarCalendario();
}

function alterarAnoInteiro(ano, mes, dia, diaSemana) {
  const chaveRegra = `${ano}-${diaSemana}`;
  regrasAnuais[chaveRegra] = proximoCiclo(obterStatusDia(ano, mes, dia, diaSemana));
  Object.keys(excecoesDias).forEach(k => {
    const [a, m, d] = k.split("-").map(Number);
    if (a === ano && new Date(a, m - 1, d).getDay() === diaSemana) delete excecoesDias[k];
  });
  if ("vibrate" in navigator) navigator.vibrate(60);
  salvarDados();
  renderizarCalendario();
}

function renderizarCalendario() {
  const grid = document.getElementById("calendario");
  const listaFeriadosEl = document.getElementById("lista-feriados-mes");
  if (!grid) return;
  grid.innerHTML = "";
  if (listaFeriadosEl) listaFeriadosEl.innerHTML = "";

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
    const chaveData = formatarChaveData(anoExibido, mesExibido, dia);

    if (status === "util") contUteis++;
    if (status === "folga") contFolgas++;
    if (status === "feriado") contFeriados++;

    if (nomeFeriado && listaFeriadosEl) {
      const tag = document.createElement("div");
      tag.className = "feriado-tag";
      tag.innerHTML = `<span>🚩</span><div><strong>${String(dia).padStart(2, '0')}/${String(mesExibido + 1).padStart(2, '0')}</strong> — ${nomeFeriado}</div>`;
      listaFeriadosEl.appendChild(tag);
    }

    const celula = document.createElement("div");
    celula.className = `dia ${status}`;
    if (excecoesDias[chaveData]) celula.classList.add("excecao");
    celula.textContent = dia;

    if (dia === dataAtual.getDate() && mesExibido === dataAtual.getMonth() && anoExibido === dataAtual.getFullYear()) {
      celula.classList.add("hoje");
    }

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

    grid.appendChild(celula);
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
  if (confirm("Deseja apagar todas as marcações e voltar ao padrão?")) {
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
    alert("Backup copiado! Cole esse código no WhatsApp ou Bloco de Notas para guardar.");
  }).catch(() => prompt("Copie o código abaixo:", codigo));
}

function importarBackup() {
  const codigo = prompt("Cole aqui o código de backup:");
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
    alert("Código inválido.");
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
  if (confirm(`Copiar os horários de ${nomeDia} para TODOS os dias da semana?`)) {
    const atual = horariosPorDia[diaPontoSelecionado];
    for (let i = 0; i <= 6; i++) horariosPorDia[i] = { ...atual };
    localStorage.setItem("meus_horarios_semana_v1", JSON.stringify(horariosPorDia));
    alert("Horários copiados!");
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

let intervaloSom = null, audioCtx = null;

function emitirBipeEVibracao() {
  if ("vibrate" in navigator) navigator.vibrate([400, 150, 400]);
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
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
// --- REGISTRO DE PONTO REAL E CÁLCULO DE BANCO DE HORAS ---
let registrosPonto = JSON.parse(localStorage.getItem("meus_registros_ponto_v1")) || {};

function horaParaMinutos(hhmm) {
  if (!hhmm || !hhmm.includes(":")) return null;
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function minutosParaTexto(min, mostrarSinal = true) {
  const sinal = min > 0 ? "+" : (min < 0 ? "-" : "");
  const abs = Math.abs(min);
  const h = String(Math.floor(abs / 60)).padStart(2, '0');
  const m = String(abs % 60).padStart(2, '0');
  return `${mostrarSinal ? sinal : ""}${h}h ${m}m`;
}

function calcularMinutosTrabalhados(reg) {
  const ent = horaParaMinutos(reg.entrada);
  const saiInt = horaParaMinutos(reg.saidaIntervalo);
  const volInt = horaParaMinutos(reg.voltaIntervalo);
  const sai = horaParaMinutos(reg.saida);

  if (ent !== null && saiInt !== null && volInt !== null && sai !== null) {
    return (saiInt - ent) + (sai - volInt);
  }
  if (ent !== null && sai !== null) {
    return sai - ent;
  }
  return null;
}

function registrarBatidaHoje() {
  const agora = new Date();
  const chaveHoje = formatarChaveData(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const horaAtual = `${String(agora.getHours()).padStart(2, '0')}:${String(agora.getMinutes()).padStart(2, '0')}`;

  if (!registrosPonto[chaveHoje]) registrosPonto[chaveHoje] = {};
  const reg = registrosPonto[chaveHoje];

  if (!reg.entrada) reg.entrada = horaAtual;
  else if (!reg.saidaIntervalo) reg.saidaIntervalo = horaAtual;
  else if (!reg.voltaIntervalo) reg.voltaIntervalo = horaAtual;
  else if (!reg.saida) reg.saida = horaAtual;

  if ("vibrate" in navigator) navigator.vibrate(50);
  localStorage.setItem("meus_registros_ponto_v1", JSON.stringify(registrosPonto));
  atualizarTelaRegistroPonto();
}

function desfazerUltimaBatida() {
  const agora = new Date();
  const chaveHoje = formatarChaveData(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const reg = registrosPonto[chaveHoje];
  if (!reg) return;

  if (reg.saida) delete reg.saida;
  else if (reg.voltaIntervalo) delete reg.voltaIntervalo;
  else if (reg.saidaIntervalo) delete reg.saidaIntervalo;
  else if (reg.entrada) delete registrosPonto[chaveHoje];

  localStorage.setItem("meus_registros_ponto_v1", JSON.stringify(registrosPonto));
  atualizarTelaRegistroPonto();
}

function atualizarTelaRegistroPonto() {
  const agora = new Date();
  const chaveHoje = formatarChaveData(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const regHoje = registrosPonto[chaveHoje] || {};

  document.getElementById("reg-entrada").textContent = regHoje.entrada || "--:--";
  document.getElementById("reg-saida-int").textContent = regHoje.saidaIntervalo || "--:--";
  document.getElementById("reg-volta-int").textContent = regHoje.voltaIntervalo || "--:--";
  document.getElementById("reg-saida").textContent = regHoje.saida || "--:--";

  const btnBater = document.getElementById("btn-bater-ponto");
  btnBater.disabled = false;
  if (!regHoje.entrada) btnBater.textContent = "🟢 Registrar Entrada";
  else if (!regHoje.saidaIntervalo) btnBater.textContent = "🍽️ Registrar Saída Intervalo";
  else if (!regHoje.voltaIntervalo) btnBater.textContent = "🔄 Registrar Volta Intervalo";
  else if (!regHoje.saida) btnBater.textContent = "🏁 Registrar Saída";
  else {
    btnBater.textContent = "✅ Jornada de Hoje Concluída";
    btnBater.disabled = true;
  }

  // Calcula saldo de hoje e banco total
  let bancoTotalMinutos = 0;
  const listaEl = document.getElementById("lista-historico");
  listaEl.innerHTML = "";

  const datasOrdenadas = Object.keys(registrosPonto).sort().reverse();

  datasOrdenadas.forEach(dataStr => {
    const r = registrosPonto[dataStr];
    const [ano, mes, dia] = dataStr.split("-").map(Number);
    const diaSemana = new Date(ano, mes - 1, dia).getDay();

    const trabMin = calcularMinutosTrabalhados(r);
    const metaMin = calcularMinutosTrabalhados(horariosPorDia[diaSemana]) || 480;
    const saldoDia = trabMin !== null ? (trabMin - metaMin) : null;

    if (saldoDia !== null) bancoTotalMinutos += saldoDia;

    if (dataStr === chaveHoje) {
      const badgeHoje = document.getElementById("saldo-hoje-badge");
      if (saldoDia === null) {
        badgeHoje.textContent = "Em andamento";
        badgeHoje.className = "saldo-badge neutro";
      } else {
        badgeHoje.textContent = `Saldo: ${minutosParaTexto(saldoDia)}`;
        badgeHoje.className = `saldo-badge ${saldoDia >= 0 ? "positivo" : "negativo"}`;
      }
    }

    const item = document.createElement("div");
    item.className = "hist-item";
    const dataBR = `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}/${ano}`;
    const resumoBatidas = `${r.entrada || "--:--"} • ${r.saidaIntervalo || "--:--"} / ${r.voltaIntervalo || "--:--"} • ${r.saida || "--:--"}`;
    const textoSaldo = saldoDia !== null ? minutosParaTexto(saldoDia) : "Incompleto";
    const classeCor = saldoDia === null ? "neutro" : (saldoDia >= 0 ? "positivo" : "negativo");

    item.innerHTML = `
      <div class="hist-item-info">
        <strong>${dataBR}</strong>
        <small>${resumoBatidas}</small>
      </div>
      <span class="saldo-badge ${classeCor}">${textoSaldo}</span>
    `;
    listaEl.appendChild(item);
  });

  if (datasOrdenadas.length === 0) {
    listaEl.innerHTML = `<small style="color:#94a3b8; text-align:center;">Nenhum ponto registrado ainda.</small>`;
  }

  const badgeTotal = document.getElementById("banco-total-badge");
  badgeTotal.textContent = `Total: ${minutosParaTexto(bancoTotalMinutos)}`;
  badgeTotal.className = `saldo-badge ${bancoTotalMinutos > 0 ? "positivo" : (bancoTotalMinutos < 0 ? "negativo" : "neutro")}`;
}

atualizarTelaRegistroPonto();