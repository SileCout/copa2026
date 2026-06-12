/* =============================================
   1. NAVBAR — EFEITO AO ROLAR
   Quando o usuário passa de 80px do topo,
   a navbar ganha fundo sólido via classe CSS.
   { passive: true } = dica de performance:
   avisa o browser que não vamos bloquear o scroll.
============================================= */
const navbar = document.querySelector('.navbar');

window.addEventListener('scroll', function () {
    if (window.scrollY > 80) {
        navbar.classList.add('navbar--scrolled');
    } else {
        navbar.classList.remove('navbar--scrolled');
    }
}, { passive: true });


/* =============================================
   2. SEÇÃO 1 — COUNTDOWN TIMER
   Data-alvo: Grande Final da Copa 2026.
   Mude a data em DATA_ALVO para qualquer evento.
============================================= */

// .getTime() transforma a data em número (ms),
// mais rápido de comparar do que objeto Date
const DATA_ALVO = new Date('2026-07-19T18:00:00').getTime();

// Referências ao DOM — capturadas uma só vez,
// fora do loop para não buscar a cada segundo
const elDias     = document.getElementById('days');
const elHoras    = document.getElementById('hours');
const elMinutos  = document.getElementById('minutes');
const elSegundos = document.getElementById('seconds');
const elLabel    = document.getElementById('countdown-label');

// Cache dos valores anteriores em variáveis JS.
// Evita ler .textContent do DOM a cada tick — mais rápido.
let cDias = '', cHoras = '', cMinutos = '', cSegundos = '';

// Garante sempre 2 dígitos: 5 → "05", 12 → "12"
function pad(n) {
    return n < 10 ? '0' + n : '' + n;
}

// Micro-animação de flip ao trocar o número.
// 1) adiciona .flip  → CSS move o número pra cima e esmaece
// 2) após 140ms troca o texto
// 3) remove .flip   → CSS volta ao normal
function animarFlip(el, novoValor) {
    el.classList.add('flip');
    setTimeout(function () {
        el.textContent = novoValor;
        el.classList.remove('flip');
    }, 140);
}

function atualizarContagem() {
    // Date.now() retorna número direto, sem criar objeto Date
    const diferenca = DATA_ALVO - Date.now();

    // Torneio encerrado: mostra zeros e para o timer
    if (diferenca <= 0) {
        elDias.textContent    = '00';
        elHoras.textContent   = '00';
        elMinutos.textContent = '00';
        elSegundos.textContent = '00';
        elLabel.textContent   = '🏆 Campeão coroado!';
        pararTimer();
        return;
    }

    // Divisão da diferença em cada unidade de tempo:
    // 86400000 ms = 1 dia | 3600000 = 1 hora | 60000 = 1 min | 1000 = 1 seg
    // Math.floor() arredonda para baixo (sem decimais)
    // O operador % (módulo) pega o resto após subtrair a unidade maior
    const d = pad(Math.floor( diferenca / 86400000 ));
    const h = pad(Math.floor((diferenca % 86400000) / 3600000));
    const m = pad(Math.floor((diferenca % 3600000)  / 60000));
    const s = pad(Math.floor((diferenca % 60000)    / 1000));

    // Só anima se o valor mudou — evita flip desnecessário
    if (cDias     !== d) { animarFlip(elDias,     d); cDias     = d; }
    if (cHoras    !== h) { animarFlip(elHoras,    h); cHoras    = h; }
    if (cMinutos  !== m) { animarFlip(elMinutos,  m); cMinutos  = m; }
    if (cSegundos !== s) { animarFlip(elSegundos, s); cSegundos = s; }
}

// Timer auto-corrigido com setTimeout.
// setInterval acumula drift: se um tick demorar 1020ms,
// o erro se soma para sempre.
// Aqui calculamos quantos ms faltam para a próxima
// virada de segundo e agendamos exatamente naquele instante.
let timeoutId;

function tick() {
    atualizarContagem();
    const msSobra = 1000 - (Date.now() % 1000);
    timeoutId = setTimeout(tick, msSobra);
}

function pararTimer() {
    clearTimeout(timeoutId);
}

// Page Visibility API:
// Pausa o timer quando a aba está em background
// (usuário não está vendo) e retoma ao voltar.
document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
        pararTimer();
    } else {
        tick();
    }
});

// Dispara imediatamente ao carregar a página
tick();


/* =============================================
   3. SEÇÕES 2–6 — FADE-IN AO ROLAR
   Um único IntersectionObserver observa TODOS
   os elementos .fade-in da página de uma vez.

   Como funciona:
   - O browser "vigia" cada elemento registrado
   - Quando 15% do elemento entra na tela (threshold: 0.15),
     a função callback é chamada
   - Adicionamos .visivel → o CSS anima opacity e transform
   - unobserve() para de vigiar o elemento após animar
     (já animou, não precisa mais ser observado)
============================================= */
const observadorFade = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
        if (entry.isIntersecting) {
            entry.target.classList.add('visivel');
            observadorFade.unobserve(entry.target);
        }
    });
}, { threshold: 0.15 });

// Registra todos os .fade-in encontrados no HTML
document.querySelectorAll('.fade-in').forEach(function (el) {
    observadorFade.observe(el);
});


/* =============================================
   4. SEÇÃO 2 — COUNTUP (NÚMEROS ANIMADOS)
   Lê o atributo data-target de cada stat
   e conta de 0 até aquele valor ao entrar na tela.

   requestAnimationFrame(fn):
   - Chama fn antes do próximo frame do browser (~60x/s)
   - Muito mais suave que setInterval para animações visuais
   - Para automaticamente quando o browser não está renderizando

   easeOutQuart: fórmula matemática de desaceleração.
   O número cresce rápido no início e freia no final,
   parecendo mais natural do que crescer em velocidade constante.
============================================= */
const observadorContador = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
        if (entry.isIntersecting) {
            const el      = entry.target;
            const alvo    = parseInt(el.dataset.target, 10);
            const duracao = 1400;               // ms totais da animação
            const inicio  = performance.now();  // timestamp de alta precisão

            function animar(agora) {
                // progresso vai de 0.0 a 1.0
                const progresso = Math.min((agora - inicio) / duracao, 1);

                // easeOutQuart: Math.pow(1 - p, 4) cria a curva de desaceleração
                const ease = 1 - Math.pow(1 - progresso, 4);

                // Mostra o valor atual proporcional ao progresso
                el.textContent = Math.floor(ease * alvo);

                if (progresso < 1) {
                    // Ainda não terminou: agenda o próximo frame
                    requestAnimationFrame(animar);
                } else {
                    // Garante que o número final seja exato
                    el.textContent = alvo;
                }
            }

            requestAnimationFrame(animar);
            observadorContador.unobserve(el);
        }
    });
}, { threshold: 0.5 }); // dispara quando 50% do elemento está visível

document.querySelectorAll('.sobre__stat-num[data-target]').forEach(function (el) {
    observadorContador.observe(el);
});


/* =============================================
   5. SEÇÃO 3 — FILTRO DE SELEÇÕES
   Ao clicar num botão de filtro:
   1. Remove .ativo de todos os botões
   2. Adiciona .ativo só no clicado
   3. Percorre todos os cards e:
      - remove .oculto se o continente bate com o filtro
      - adiciona .oculto se não bate
   classList.toggle(classe, condicao):
   - se condição = true  → adiciona a classe
   - se condição = false → remove a classe
============================================= */
const botoesFiltro = document.querySelectorAll('.sel__filtro');
const cardsSelecao = document.querySelectorAll('.sel__card');

botoesFiltro.forEach(function (btn) {
    btn.addEventListener('click', function () {
        const filtro = this.dataset.filtro;

        // Atualiza o botão ativo
        botoesFiltro.forEach(function (b) { b.classList.remove('ativo'); });
        this.classList.add('ativo');

        // Mostra ou oculta cada card
        cardsSelecao.forEach(function (card) {
            const corresponde = filtro === 'todos'
                || card.dataset.continente === filtro;

            card.classList.toggle('oculto', !corresponde);
        });
    });
});


/* =============================================
   6. SEÇÃO 7 — NEWSLETTER (VALIDAÇÃO DE E-MAIL)
   Fluxo ao clicar em "Inscrever":
   1. Lê o valor do input
   2. Verifica se está vazio
   3. Valida o formato com uma regex
   4. Se inválido: mostra mensagem de erro
   5. Se válido: simula envio (1.2s), mostra sucesso

   O que é regex?
   É um padrão de texto. /^[^\s@]+@[^\s@]+\.[^\s@]+$/
   lê-se: "qualquer coisa, arroba, qualquer coisa, ponto, qualquer coisa"
   — o formato básico de um e-mail válido.
============================================= */
const emailInput = document.getElementById('news-email');
const newsBtn    = document.getElementById('news-btn');
const feedback   = document.getElementById('news-feedback');

function emailValido(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function mostrarFeedback(msg, tipo) {
    // tipo = 'sucesso' ou 'erro'
    feedback.textContent = msg;
    feedback.className   = 'news__feedback ' + tipo;
}

function limparFeedback() {
    feedback.textContent = '';
    feedback.className   = 'news__feedback';
}

newsBtn.addEventListener('click', function () {
    const email = emailInput.value.trim();
    limparFeedback();

    // Validação 1: campo vazio
    if (!email) {
        mostrarFeedback('⚠️ Por favor, insira seu e-mail.', 'erro');
        emailInput.focus();
        return; // para aqui, não continua
    }

    // Validação 2: formato inválido
    if (!emailValido(email)) {
        mostrarFeedback('⚠️ E-mail inválido. Verifique o formato.', 'erro');
        emailInput.focus();
        return;
    }

    // Tudo certo: estado de "enviando"
    newsBtn.textContent  = 'Enviando...';
    newsBtn.disabled     = true;
    emailInput.disabled  = true;

    // Simula delay de envio para servidor (1.2 segundos)
    // Em produção real, aqui entraria um fetch() para uma API
    setTimeout(function () {
        mostrarFeedback('✅ Inscrição confirmada! Boas-vindas ao time.', 'sucesso');
        emailInput.value    = '';
        newsBtn.textContent = 'Inscrever →';
        newsBtn.disabled    = false;
        emailInput.disabled = false;
    }, 1200);
});

// Permite confirmar o formulário pressionando Enter no input
emailInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
        newsBtn.click();
    }
});