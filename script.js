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
// --- GERADOR DE IMAGEM E COMPARTILHAMENTO DA ESCALA ---
async function compartilharEscalaImagem() {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  const largura = 720;
  const altura = 860;
  canvas.width = largura;
  canvas.height = altura;

  // Fundo escuro elegante
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, largura, altura);

  // Cabeçalho
  const nomeMes = new Date(anoExibido, mesExibido).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("MINHA ESCALA & FOLGAS", 48, 65);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 40px sans-serif";
  ctx.fillText(nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1), 48, 112);

  // Legenda no topo
  const legendas = [
    { cor: "#475569", texto: "Útil" },
    { cor: "#10b981", texto: "Folga" },
    { cor: "#f43f5e", texto: "Feriado" }
  ];
  legendas.forEach((leg, idx) => {
    const lx = 48 + idx * 140;
    ctx.fillStyle = leg.cor;
    ctx.beginPath();
    ctx.arc(lx + 8, 152, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 20px sans-serif";
    ctx.fillText(leg.texto, lx + 26, 159);
  });

  // Dias da semana
  const diasSem = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];
  const margemX = 48;
  const espaco = 8;
  const tamCelula = (largura - margemX * 2 - espaco * 6) / 7;

  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 18px sans-serif";
  ctx.textAlign = "center";
  diasSem.forEach((d, i) => {
    const cx = margemX + i * (tamCelula + espaco) + tamCelula / 2;
    ctx.fillText(d, cx, 215);
  });

  // Grade dos dias
  const primeiroDiaSemana = new Date(anoExibido, mesExibido, 1).getDay();
  const totalDiasMes = new Date(anoExibido, mesExibido + 1, 0).getDate();
  let uteis = 0, folgas = 0, feriados = 0;

  let linha = 0;
  let coluna = primeiroDiaSemana;

  for (let dia = 1; dia <= totalDiasMes; dia++) {
    const diaSemana = new Date(anoExibido, mesExibido, dia).getDay();
    const status = obterStatusDia(anoExibido, mesExibido, dia, diaSemana);

    if (status === "util") uteis++;
    if (status === "folga") folgas++;
    if (status === "feriado") feriados++;

    const x = margemX + coluna * (tamCelula + espaco);
    const y = 235 + linha * (tamCelula + espaco);

    // Cor do quadradinho
    if (status === "folga") ctx.fillStyle = "#10b981";
    else if (status === "feriado") ctx.fillStyle = "#f43f5e";
    else if (status === "fim-semana") ctx.fillStyle = "#334155";
    else ctx.fillStyle = "#1e293b";

    ctx.beginPath();
    ctx.roundRect(x, y, tamCelula, tamCelula, 16);
    ctx.fill();

    // Número do dia
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText(String(dia), x + tamCelula / 2, y + tamCelula / 2 + 9);

    coluna++;
    if (coluna > 6) {
      coluna = 0;
      linha++;
    }
  }

  // Resumo no rodapé da imagem
  const rodapeY = 775;
  ctx.textAlign = "left";
  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 22px sans-serif";
  ctx.fillText(`Dias Úteis: ${uteis}   •   Folgas: ${folgas}   •   Feriados: ${feriados}`, 48, rodapeY);

  // Converte para arquivo PNG e abre o compartilhamento do celular
  canvas.toBlob(async (blob) => {
    const arquivo = new File([blob], `escala-${mesExibido + 1}-${anoExibido}.png`, { type: "image/png" });

    if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
      try {
        await navigator.share({
          title: `Minha Escala - ${nomeMes}`,
          text: `Confira minha escala de ${nomeMes}:`,
          files: [arquivo]
        });
        return;
      } catch (err) {
        // Usuário cancelou o compartilhamento
      }
    }

    // Caso esteja no computador, faz o download direto da imagem PNG
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `escala-${mesExibido + 1}-${anoExibido}.png`;
    link.click();
  }, "image/png");
}
// --- GERADOR AUTOMÁTICO DE ESCALAS (12x36, 6x1, 5x2) ---
function inicializarDataGerador() {
  const inputData = document.getElementById("data-inicio-folga");
  if (inputData && !inputData.value) {
    const hoje = new Date();
    inputData.value = formatarChaveData(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  }
}

// --- JANELA E LÓGICA DO GERADOR DE ESCALAS FLEXÍVEL ---
function abrirModalGerador() {
  inicializarDataGerador();
  alternarOpcoesGerador();
  document.getElementById("modal-gerador").classList.remove("oculto");
  if ("vibrate" in navigator) navigator.vibrate(25);
}

function fecharModalGerador() {
  document.getElementById("modal-gerador").classList.add("oculto");
}

function alternarOpcoesGerador() {
  const tipo = document.getElementById("tipo-escala").value;
  const box5x2 = document.getElementById("box-folgas-5x2");
  const labelData = document.getElementById("label-data-gerador");

  if (tipo === "5x2") {
    box5x2.classList.remove("oculto");
    labelData.textContent = "Aplicar essa escala a partir do dia:";
  } else {
    box5x2.classList.add("oculto");
    labelData.textContent = "Data da sua primeira folga:";
  }
}

function toggleDiaFolga5x2(botao) {
  botao.classList.toggle("ativo");
  if ("vibrate" in navigator) navigator.vibrate(20);
}

async function gerarEscalaAutomatica() {
  const tipo = document.getElementById("tipo-escala").value;
  const dataRefStr = document.getElementById("data-inicio-folga").value;

  if (!dataRefStr) {
    mostrarAviso("Data Necessária", "Selecione uma data de início antes de aplicar.", "📅");
    return;
  }

  const [anoRef, mesRef, diaRef] = dataRefStr.split("-").map(Number);
  const dataBase = new Date(anoRef, mesRef - 1, diaRef);
  const fimDoAno = new Date(anoRef, 11, 31);

  if (tipo === "5x2") {
    // Coleta quais dias da semana o usuário deixou marcados em verde
    const diasFolgaEscolhidos = [];
    document.querySelectorAll("#dias-folga-5x2 .btn-folga-dia.ativo").forEach(btn => {
      diasFolgaEscolhidos.push(Number(btn.getAttribute("data-dia")));
    });

    if (diasFolgaEscolhidos.length === 0) {
      mostrarAviso("Escolha as Folgas", "Selecione pelo menos 1 dia da semana para ser sua folga.", "🗓️");
      return;
    }

    // Percorre da data escolhida até 31 de Dezembro aplicando a nova regra
    let cursor = new Date(dataBase);
    while (cursor <= fimDoAno) {
      const chave = formatarChaveData(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
      const diaSem = cursor.getDay();
      const ehFeriadoOficial = obterNomeFeriado(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());

      if (diasFolgaEscolhidos.includes(diaSem)) {
        excecoesDias[chave] = "folga";
      } else if (!ehFeriadoOficial) {
        excecoesDias[chave] = "util";
      }
      cursor.setDate(cursor.getDate() + 1);
    }
  } else {
    // Ciclo contínuo (12x36 = 2 dias; 6x1 = 7 dias)
    const tamanhoCiclo = tipo === "12x36" ? 2 : 7;
    let cursor = new Date(dataBase);
    let contadorDias = 0;

    while (cursor <= fimDoAno) {
      const chave = formatarChaveData(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
      const ehFeriadoOficial = obterNomeFeriado(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());

      if (contadorDias % tamanhoCiclo === 0) {
        excecoesDias[chave] = "folga";
      } else if (!ehFeriadoOficial) {
        excecoesDias[chave] = "util";
      }
      cursor.setDate(cursor.getDate() + 1);
      contadorDias++;
    }
  }

  fecharModalGerador();
  if ("vibrate" in navigator) navigator.vibrate([50, 50, 50]);
  salvarDados();
  mesExibido = mesRef - 1;
  anoExibido = anoRef;
  renderizarCalendario();
  mostrarAviso("Escala Aplicada!", `Seus dias foram preenchidos a partir de ${String(diaRef).padStart(2,'0')}/${String(mesRef).padStart(2,'0')} até dezembro.`, "✨");
}

inicializarDataGerador();
// --- ALTERNADOR DE TEMA CLARO / ESCURO ---
function aplicarTemaSalvo() {
  const tema = localStorage.getItem("meu_tema_app_v1") || "escuro";
  const ehClaro = (tema === "claro");
  document.body.classList.toggle("tema-claro", ehClaro);
  const btn = document.getElementById("btn-tema");
  if (btn) btn.textContent = ehClaro ? "🌙" : "☀️";
}

function alternarTema() {
  const ehClaroAtual = document.body.classList.contains("tema-claro");
  const novoTema = ehClaroAtual ? "escuro" : "claro";
  localStorage.setItem("meu_tema_app_v1", novoTema);
  if ("vibrate" in navigator) navigator.vibrate(30);
  aplicarTemaSalvo();
}
// --- SISTEMA DE AVISOS E CONFIRMAÇÕES PERSONALIZADOS ---
function mostrarAviso(titulo, mensagem, icone = "✅") {
  return new Promise((resolve) => {
    const modal = document.getElementById("modal-aviso");
    document.getElementById("aviso-icone").textContent = icone;
    document.getElementById("aviso-titulo").textContent = titulo;
    document.getElementById("aviso-mensagem").textContent = mensagem;

    const btnCancel = document.getElementById("btn-aviso-cancelar");
    const btnOk = document.getElementById("btn-aviso-ok");

    btnCancel.classList.add("oculto");
    btnOk.textContent = "Entendi";
    modal.classList.remove("oculto");

    btnOk.onclick = () => {
      modal.classList.add("oculto");
      resolve(true);
    };
  });
}

function pedirConfirmacao(titulo, mensagem, icone = "❓") {
  return new Promise((resolve) => {
    const modal = document.getElementById("modal-aviso");
    document.getElementById("aviso-icone").textContent = icone;
    document.getElementById("aviso-titulo").textContent = titulo;
    document.getElementById("aviso-mensagem").textContent = mensagem;

    const btnCancel = document.getElementById("btn-aviso-cancelar");
    const btnOk = document.getElementById("btn-aviso-ok");

    btnCancel.classList.remove("oculto");
    btnOk.textContent = "Confirmar";
    modal.classList.remove("oculto");

    btnCancel.onclick = () => {
      modal.classList.add("oculto");
      resolve(false);
    };
    btnOk.onclick = () => {
      modal.classList.add("oculto");
      resolve(true);
    };
  });
}

// Sobrescreve as funções antigas para usarem o novo visual
async function resetarAlteracoes() {
  const ok = await pedirConfirmacao(
    "Restaurar Padrão",
    "Deseja apagar todas as suas marcações do ano e voltar ao calendário original?",
    "🗑️"
  );
  if (ok) {
    regrasAnuais = {};
    excecoesDias = {};
    salvarDados();
    renderizarCalendario();
    mostrarAviso("Calendário Restaurado", "Todas as datas voltaram ao padrão oficial.", "🔄");
  }
}

async function exportarBackup() {
  const dados = { regrasAnuais, excecoesDias, horariosPorDia, configAlarme };
  const codigo = btoa(encodeURIComponent(JSON.stringify(dados)));
  try {
    await navigator.clipboard.writeText(codigo);
    mostrarAviso(
      "Backup Copiado!",
      "O código de segurança foi copiado. Cole no seu WhatsApp ou Bloco de Notas para guardar.",
      "📤"
    );
  } catch (e) {
    prompt("Copie o código abaixo para guardar:", codigo);
  }
}

async function copiarParaTodosOsDias() {
  const nomeDia = nomesDiasSemana[diaPontoSelecionado];
  const ok = await pedirConfirmacao(
    "Copiar Horários",
    `Deseja aplicar os horários de ${nomeDia} para TODOS os outros dias da semana?`,
    "📋"
  );
  if (ok) {
    const atual = horariosPorDia[diaPontoSelecionado];
    for (let i = 0; i <= 6; i++) horariosPorDia[i] = { ...atual };
    localStorage.setItem("meus_horarios_semana_v1", JSON.stringify(horariosPorDia));
    mostrarAviso("Horários Atualizados", "Todos os dias da semana agora usam esse horário!", "⏰");
  }
}

async function gerarEscalaAutomatica() {
  const tipo = document.getElementById("tipo-escala").value;
  const dataRefStr = document.getElementById("data-inicio-folga").value;

  if (!dataRefStr) {
    mostrarAviso("Data Necessária", "Escolha a data da sua primeira folga antes de gerar a escala.", "📅");
    return;
  }

  const [anoRef, mesRef, diaRef] = dataRefStr.split("-").map(Number);
  const ok = await pedirConfirmacao(
    `Gerar Escala ${tipo}`,
    `Preencher automaticamente a partir de ${String(diaRef).padStart(2,'0')}/${String(mesRef).padStart(2,'0')}/${anoRef} até dezembro?`,
    "⚙️"
  );
  if (!ok) return;

  for (let d = 0; d <= 6; d++) delete regrasAnuais[`${anoRef}-${d}`];

  if (tipo === "5x2") {
    regrasAnuais[`${anoRef}-0`] = "folga";
    regrasAnuais[`${anoRef}-6`] = "folga";
  } else {
    const tamanhoCiclo = tipo === "12x36" ? 2 : 7;
    let cursor = new Date(anoRef, mesRef - 1, diaRef);
    const fimDoAno = new Date(anoRef, 11, 31);
    let contadorDias = 0;

    while (cursor <= fimDoAno) {
      const chave = formatarChaveData(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
      const ehFeriadoOficial = obterNomeFeriado(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
      if (contadorDias % tamanhoCiclo === 0) excecoesDias[chave] = "folga";
      else if (!ehFeriadoOficial) excecoesDias[chave] = "util";
      cursor.setDate(cursor.getDate() + 1);
      contadorDias++;
    }
  }

  if ("vibrate" in navigator) navigator.vibrate([50, 50, 50]);
  salvarDados();
  mesExibido = mesRef - 1;
  anoExibido = anoRef;
  renderizarCalendario();
  mostrarAviso("Escala Gerada!", `Sua escala ${tipo} foi preenchida até dezembro de ${anoRef}.`, "✨");
}
// --- CAMPO DE TEXTO PERSONALIZADO E RESTAURAÇÃO DE BACKUP ---
function pedirTexto(titulo, mensagem, icone = "📥", placeholder = "Cole aqui...") {
  return new Promise((resolve) => {
    const modal = document.getElementById("modal-aviso");
    const input = document.getElementById("aviso-input");
    const btnCancel = document.getElementById("btn-aviso-cancelar");
    const btnOk = document.getElementById("btn-aviso-ok");

    document.getElementById("aviso-icone").textContent = icone;
    document.getElementById("aviso-titulo").textContent = titulo;
    document.getElementById("aviso-mensagem").textContent = mensagem;

    input.value = "";
    input.placeholder = placeholder;
    input.classList.remove("oculto");

    btnCancel.classList.remove("oculto");
    btnOk.textContent = "Confirmar";
    modal.classList.remove("oculto");
    setTimeout(() => input.focus(), 100);

    const fechar = (valor) => {
      input.classList.add("oculto");
      modal.classList.add("oculto");
      resolve(valor);
    };

    btnCancel.onclick = () => fechar(null);
    btnOk.onclick = () => fechar(input.value);
  });
}

async function importarBackup() {
  const codigo = await pedirTexto(
    "Restaurar Backup",
    "Cole abaixo o código de segurança que você salvou anteriormente:",
    "📥",
    "Cole o código de backup aqui..."
  );

  if (!codigo || !codigo.trim()) return;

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
    if (typeof atualizarTelaRegistroPonto === "function") atualizarTelaRegistroPonto();

    if ("vibrate" in navigator) navigator.vibrate([40, 40, 40]);
    mostrarAviso("Backup Restaurado!", "Todas as suas folgas e horários de ponto foram recuperados com sucesso.", "✅");
  } catch (e) {
    mostrarAviso("Código Inválido", "Não foi possível ler esse backup. Confira se você copiou o código inteiro sem espaços extras.", "⚠️");
  }
}
// --- CONTROLE DO PAINEL EDGE (TOQUE E ARRASTE) ---
function abrirPainelEdge() {
  const container = document.getElementById("edge-container");
  const backdrop = document.getElementById("edge-backdrop");
  if (container) container.classList.add("aberto");
  if (backdrop) backdrop.classList.remove("oculto");
  if ("vibrate" in navigator) navigator.vibrate(25);
}

function fecharPainelEdge() {
  const container = document.getElementById("edge-container");
  const backdrop = document.getElementById("edge-backdrop");
  if (container) container.classList.remove("aberto");
  if (backdrop) backdrop.classList.add("oculto");
}

function alternarPainelEdge() {
  const container = document.getElementById("edge-container");
  if (container && container.classList.contains("aberto")) fecharPainelEdge();
  else abrirPainelEdge();
}

function acaoEdge(tipo) {
  fecharPainelEdge();
  if (tipo === "tema" && typeof alternarTema === "function") alternarTema();
  else if (tipo === "compartilhar" && typeof compartilharEscalaImagem === "function") compartilharEscalaImagem();
  else if (tipo === "copiar_backup" && typeof exportarBackup === "function") exportarBackup();
  else if (tipo === "restaurar_backup" && typeof importarBackup === "function") importarBackup();
}

document.addEventListener("DOMContentLoaded", () => {
  const handle = document.getElementById("edge-handle");
  if (!handle) return;

  let inicioX = 0;

  handle.addEventListener("click", (e) => {
    e.preventDefault();
    abrirPainelEdge();
  });

  handle.addEventListener("touchstart", (e) => {
    inicioX = e.touches[0].clientX;
  }, { passive: true });

  handle.addEventListener("touchmove", (e) => {
    const atualX = e.touches[0].clientX;
    if (inicioX - atualX > 12) {
      abrirPainelEdge();
    }
  }, { passive: true });
});
// Garante ativação imediata mesmo se a página já carregou
(function() {
  const handle = document.getElementById("edge-handle");
  if (!handle) return;
  let inicioX = 0;
  handle.onclick = () => abrirPainelEdge();
  handle.ontouchstart = (e) => { inicioX = e.touches[0].clientX; };
  handle.ontouchmove = (e) => { if (inicioX - e.touches[0].clientX > 12) abrirPainelEdge(); };
})();