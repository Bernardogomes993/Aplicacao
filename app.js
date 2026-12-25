const formPublicarViagem = document.querySelector(".formulario-publicarViagem");
const utilizadorAtual = JSON.parse(localStorage.getItem("utilizadorAtual"));

const paginasPublicas = [
    "",
    "index",
    "index.html",
    "paginaConta",
    "paginaConta.html",
    "criarConta_login",
    "criarConta_login.html",
    "criarConta2",
    "criarConta2.html",
    "criarContaValidacao",
    "criarContaValidacao.html",
    "login2",
    "login2.html"
];

const paginaAtual = window.location.pathname.split("/").pop() || "index.html";

if (!utilizadorAtual && !paginasPublicas.includes(paginaAtual)) {
    window.location.href = "paginaConta.html";
}


function obterValorRadio(nameRadio){
    var selection = document.getElementsByName(nameRadio);
    for( let i = 0 ; i < selection.length; i++){
        if(selection[i].checked){
            return selection[i].value;
        }
    }
}


class Viagem{
    constructor(aViagemOrigem , aViagemDestino , aData , aHora , aHoraChegada , aCusto , 
        aVeiculo , aNumeroLugares , aCondutorId , aCondutorNome)
        {
        this.id = crypto.randomUUID();
        this.viagemOrigem = aViagemOrigem;
        this.viagemDestino = aViagemDestino;
        this.viagemData = aData;
        this.viagemHora = aHora;
        this.viagemHoraChegada = aHoraChegada;
        this.viagemCusto = aCusto;
        this.viagemVeiculo = aVeiculo;
        this.numeroLugares = aNumeroLugares;
        this.condutorId = aCondutorId , 
        this.condutorNome = aCondutorNome
    }
}

async function moradaExiste(morada) {
    const query = encodeURIComponent(morada);
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=pt&limit=1&q=${query}`;

    try {
        const resposta = await fetch(url);
        const dados = await resposta.json();
        return dados.length > 0; 
    } catch (erro) {
        
        console.warn("Erro ao validar morada:", erro);
        return true;
    }
}

function validarPublicarViagem(origem , destino , data , hora , aHoraChegada){
    const origemTratada = origem.trim().toLowerCase();
    const destinoTratado = destino.trim().toLowerCase();
    const validacao ={
        valida: false,
        mensagem: ""
    }

    if(origemTratada === destinoTratado){
        validacao.mensagem = "A origem e o destino não podem ser iguais.";
        return validacao;
    }

    const hoje = new Date();
    const dataHoje = hoje.toISOString().split("T")[0];
    if(data < dataHoje){
        validacao.mensagem = "A data da viagem não pode ser no passado!";
        return validacao;
    }

    if(data === dataHoje){
        const horaAtual = hoje.toTimeString().slice(0 , 5);
        if(hora <= horaAtual){
            validacao.mensagem = "Para viagens hoje, escolhe uma hora futura";
            return validacao;
        }
    }

    if(hora > aHoraChegada){
        validacao.mensagem = "A hora de partida não pode ser maior do que a hora de chegada";
        return validacao;
    }

    validacao.valida = true;
    return validacao;
   
}

if(formPublicarViagem){
    const mensagemForm = document.getElementById("mensagemForm");
    formPublicarViagem.addEventListener("submit", async (e) =>{
        e.preventDefault();
        const origem = document.getElementById("origem").value;
        const destino = document.getElementById("destino").value;
        const data = document.getElementById("data").value;
        const hora = document.getElementById("hora").value;
        const horaChegada = document.getElementById("horaChegada").value;
        const custo = obterValorRadio("custo");
        const veiculo = document.getElementById("lista-veiculos").value;
        const numeroLugares = document.getElementById("numero-lugares").value;
        
        const validacao = validarPublicarViagem(origem , destino , data , hora , horaChegada);

        if(!validacao.valida){
            mensagemForm.textContent = validacao.mensagem;
            mensagemForm.className ="mt-2 fw-semibold msg-erro";
            setTimeout(() => {
                mensagemForm.textContent = "";
                mensagemForm.className = "mt-2 fw-semibold";
            }, 3000);

            return;
        }

        const origemValida = await moradaExiste(origem);
        if (!origemValida) {
            mensagemForm.textContent = "A origem indicada não parece existir em Portugal.";
            mensagemForm.className = "mt-2 fw-semibold msg-erro";
            return;
        }

        const destinoValido = await moradaExiste(destino);
        if (!destinoValido) {
            mensagemForm.textContent = "O destino indicado não parece existir em Portugal.";
            mensagemForm.className = "mt-2 fw-semibold msg-erro";
            return;
        }


        if(!utilizadorAtual){
           mensagemForm.textContent = "Precisas de iniciar sessão para publicar uma viagem.";
           mensagemForm.className = "mt-2 fw-semibold msg-erro";
           return;
        }

         const viagem = new Viagem(origem , destino , data , hora , 
            horaChegada , custo , veiculo , Number(numeroLugares), utilizadorAtual.id , utilizadorAtual.username);
     

        const viagens = JSON.parse(localStorage.getItem("viagens")) || [];
        viagens.push(viagem);
        localStorage.setItem("viagens" , JSON.stringify(viagens));
      
        mensagemForm.textContent = "Viagem publicada com sucesso!";
        mensagemForm.className ="mt-2 fw-semibold msg-sucesso";
        setTimeout(() => {
                mensagemForm.textContent = "";
                mensagemForm.className = "mt-2 fw-semibold";
            }, 3000);

            formPublicarViagem.reset();
        });

    formPublicarViagem.addEventListener("input", () => {
    mensagemForm.textContent = "";
    });
}

function viagemEstaNos7Dias(dataViagem){
    const dataHoje = new Date();
    dataHoje.setHours(0 , 0 , 0 ,0);

    const data = new Date(dataViagem + "T00:00:00");
    const diferencaMilisegundos = data - dataHoje;
    const diferencaDias = diferencaMilisegundos / (24 * 60 * 60 * 1000);
    if(diferencaDias >= 0 && diferencaDias <= 7){
        return true;
    }
    else{
        return false;
    }

}

function formatarData(dataISO){
        const [ano  ,mes , dia] = dataISO.split("-");
        return `${dia}/${mes}/${ano}`;
}

function funcTextoVagas(viagem){
    if( Number(viagem.numeroLugares) === 1){
        return "1 Lugar";
    }

    else{
        return `${viagem.numeroLugares} lugares`;
    }
}

function getURL(viagem , origem){
    if(origem == true){
        return encodeURIComponent(viagem.viagemOrigem);
    }

    else{
        return encodeURIComponent(viagem.viagemDestino);
    }
}

const listaBoleias = document.querySelector(".lista-boleias");



function verDetalhes(id) {
    window.location.href = `verDetalhes.html?id=${id}`;
}

const seccaoDetalhes = document.querySelector(".main-sectionDetalhes");
if (seccaoDetalhes){
    const params = new URLSearchParams(window.location.search);
    const idViagem = params.get("id");

    const viagens = JSON.parse(localStorage.getItem("viagens")) || [];
    let viagemEncontrada = null;

    for(let i = 0 ; i < viagens.length ; i++){

        if(viagens[i].id === idViagem){
            viagemEncontrada = viagens[i];
            break;
        }
    }

    if(viagemEncontrada === null){
        seccaoDetalhes.innerHTML = `<p class="msg-erro"> Viagem não encontrada </p>`;
    }

    else{
        const dataFormatada = formatarData(viagemEncontrada.viagemData);
        const textoVagas = funcTextoVagas(viagemEncontrada);
        const origemURL = getURL(viagemEncontrada , true);
        const destinoURL = getURL(viagemEncontrada , false);
        const condutor = viagemEncontrada.condutorNome;

        //Titulo e lista
        document.getElementById("detalheTitulo").innerHTML =
           `<i class="fa-solid fa-route"></i> ${viagemEncontrada.viagemOrigem} → ${viagemEncontrada.viagemDestino}`

        document.getElementById("detalheOrigem").textContent =
            `${viagemEncontrada.viagemOrigem}: ${viagemEncontrada.viagemHora}`;
        
        document.getElementById("detalheDestino").textContent =
            `${viagemEncontrada.viagemDestino}: ${viagemEncontrada.viagemHoraChegada}`;
        
        document.getElementById("detalheData").textContent =
            dataFormatada;
        document.getElementById("detalheLugares").textContent =
            textoVagas;
        
        document.getElementById("condutorInfo").textContent = condutor;
        

        //Mapa e link do google maps
        document.getElementById("detalheMapa").src =
            `https://maps.google.com/maps?saddr=${origemURL}&daddr=${destinoURL}&output=embed`;

        document.getElementById("detalheLinkMapa").href =
            `https://www.google.com/maps/dir/?api=1&origin=${origemURL}&destination=${destinoURL}`;

        // Custo
        document.getElementById("detalheCusto").innerHTML =
            `${viagemEncontrada.viagemCusto}&euro;`;

        const btnReservar = document.getElementById("btnReservar");
        const btnListaEspera = document.getElementById("btnListaEspera");

        function atualizarEstadoBotoes(lugares , jaReservou , jaNaEspera){
            if(viagemEncontrada.condutorId === utilizadorAtual.id){
                btnReservar.classList.remove("d-none");
                btnReservar.disabled = true;
                btnReservar.textContent = "A tua viagem";
                btnListaEspera.classList.add("d-none");
                return;
            }

            if(jaReservou){
                btnReservar.classList.remove("d-none");
                btnReservar.disabled = true;
                btnReservar.textContent = "Já Reservada";
                btnListaEspera.classList.add("d-none");
            }
            else{
                if(Number(lugares) > 0){
                    btnReservar.classList.remove("d-none");
                    btnReservar.disabled = false;
                    btnReservar.textContent = "Reservar";
                    btnListaEspera.classList.add("d-none");
                }

                else{
                    btnReservar.classList.add("d-none");
                    btnListaEspera.classList.remove("d-none");

                    if(jaNaEspera){
                        btnListaEspera.disabled = true;
                        btnListaEspera.textContent = "Já em lista de espera";

                    }

                    else{
                        btnListaEspera.disabled = false;
                        btnListaEspera.textContent = "Entrar em Lista de Espera";
                    }
                }
            }
        }

        const reservasIniciais = JSON.parse(localStorage.getItem("reservas")) || [];
        const listaEsperaInicial = JSON.parse(localStorage.getItem("listaEspera")) || [];
        let jaReservou = false;
        let jaListaEspera = false;
        for(let i = 0 ; i < reservasIniciais.length ; i++){

            if( (reservasIniciais[i].viagemId === viagemEncontrada.id) && (reservasIniciais[i].utilizadorId === utilizadorAtual.id)){
                jaReservou = true;
                break;
            }
        }

        for(let i = 0 ; i < listaEsperaInicial.length ; i++){

            if( (listaEsperaInicial[i].viagemId === viagemEncontrada.id) && (listaEsperaInicial[i].utilizadorId === utilizadorAtual.id)){
                jaListaEspera = true;
                break;
            }
        }

        atualizarEstadoBotoes(viagemEncontrada.numeroLugares , jaReservou , jaListaEspera);

        btnReservar.addEventListener("click" , () =>{
            let reservas = JSON.parse(localStorage.getItem("reservas")) || [];
            let jaTemReserva = false;
            for(let i= 0 ; i < reservas.length ; i++){
                if( (reservas[i].viagemId === viagemEncontrada.id) && (reservas[i].utilizadorId === utilizadorAtual.id) ){
                    jaTemReserva = true;
                    break;
                }
            }

            if(jaTemReserva || Number(viagemEncontrada.numeroLugares) <= 0){
                return;
            }

            viagemEncontrada.numeroLugares = Number(viagemEncontrada.numeroLugares) - 1;

            for(let i = 0 ; i < viagens.length ; i++){
                if(viagens[i].id === viagemEncontrada.id){
                    viagens[i] = viagemEncontrada;
                    break;
                }
            }

            localStorage.setItem("viagens" , JSON.stringify(viagens));

            const utilizadorReserva = {
                viagemId : viagemEncontrada.id , 
                utilizadorId: utilizadorAtual.id
            };

            reservas.push(utilizadorReserva);
            localStorage.setItem("reservas" , JSON.stringify(reservas) );
            
            document.getElementById("detalheLugares").textContent = funcTextoVagas(viagemEncontrada);
            atualizarEstadoBotoes(viagemEncontrada.numeroLugares , true , false);
            alert("Viagem reservada com sucesso!");
        });

        btnListaEspera.addEventListener("click" , () =>{
            const listaEspera = JSON.parse(localStorage.getItem("listaEspera")) || [];
            let jaEspera = false;

            for(let i = 0 ; i < listaEspera.length ; i++){

                if( (listaEspera[i].viagemId === viagemEncontrada.id)  && (listaEspera[i].utilizadorId === utilizadorAtual.id) ){
                    jaEspera = true;
                    break;
                }
            }

            if(!jaEspera){
                const utilizadorListaEspera = {
                    viagemId: viagemEncontrada.id , 
                    utilizadorId : utilizadorAtual.id
                }

                listaEspera.push(utilizadorListaEspera);
            }

            localStorage.setItem("listaEspera" , JSON.stringify(listaEspera));
            atualizarEstadoBotoes(viagemEncontrada.numeroLugares , false , true);
            alert("Entraste em lista de espera!");
        });

       
    }
}

const formPesquisa = document.querySelector(".form-boleia");

if(formPesquisa){

    formPesquisa.addEventListener( "submit" , (e) =>{

        e.preventDefault();
        const origem = encodeURIComponent(document.getElementById("origem").value.trim());
        const destino = encodeURIComponent(document.getElementById("destino").value.trim());
        const data = encodeURIComponent(document.getElementById("data").value);
        window.location.href =`pesquisarViagem.html?origem=${origem}&destino=${destino}&data=${data}`;

    });
}

function apresentaDados(viagem , lista){
    const origemURL = getURL(viagem , true);
            const destinoURL = getURL(viagem , false);
            const textoVagas = funcTextoVagas (viagem);
            const nomeCondutor = viagem.condutorNome || "Não identificado";

            lista.innerHTML += 
                `<div class = "card">
                    <iframe 
                        class="card-img-top img-itinerario"
                        src="https://maps.google.com/maps?saddr=${origemURL}&daddr=${destinoURL}&output=embed"
                        loading="lazy"
                        allowfullscreen>
                    </iframe>

                    <a href="https://www.google.com/maps/dir/?api=1&origin=${origemURL}&destination=${destinoURL}" target="_blank">
                        Abrir percurso no Google Maps
                    </a>

                     <div class="card-body">
                        <h4 class="card-title">${viagem.viagemOrigem}-${viagem.viagemDestino}</h4>
                        <p class="card-text">Data: ${formatarData(viagem.viagemData)}</p>
                    </div>
                    <ul class="list-group list-group-flush">
                        <li class="list-group-item">Origem: ${viagem.viagemOrigem} - ${viagem.viagemHora}</li>
                        <li class="list-group-item">Destino: ${viagem.viagemDestino}- ${viagem.viagemHoraChegada}</li>
                        <li class="list-group-item">Nº de Vagas: ${textoVagas}</li>
                        <li class="list-group-item"><i class="fa-solid fa-user"></i> Condutor: ${nomeCondutor}</li>
                    </ul>

                     <div class="card-body">
                        <button class="cartao-btn" onclick="verDetalhes('${viagem.id}')">Ver Detalhes</button>
                    </div>
                </div>
                `;
}

const listaResultados = document.getElementById("listaResultados");

if(listaBoleias && !listaResultados){
    const viagens = JSON.parse(localStorage.getItem("viagens")) || [];
    const viagensProximas = [];
    for(let i = 0 ; i < viagens.length ; i++){

        if(viagemEstaNos7Dias(viagens[i].viagemData)){
            viagensProximas.push(viagens[i]);
        }
    }
  
    if(viagensProximas.length === 0){
        listaBoleias.innerHTML = `<p class="text-muted"> Não existem boleias agendadas
        para os próximos 7 dias </p>`;
    }

    else{
        listaBoleias.innerHTML = "";

        for(let i = 0 ; i < viagensProximas.length ; i++){
            apresentaDados(viagensProximas[i] , listaBoleias);
        }
    }

}

if(listaResultados){
    const params = new URLSearchParams(window.location.search);
    const origemPesquisa = (params.get("origem") || "").toLowerCase();
    const destinoPesquisa = (params.get("destino") || "").toLowerCase();
    const dataPesquisa = params.get("data") || "";

    const viagens = JSON.parse( localStorage.getItem("viagens")) || [];
    const resultados = [];

    for(let i = 0 ; i < viagens.length ; i++){

        const viagem = viagens[i];
        const origemOK = viagem.viagemOrigem.toLowerCase().includes(origemPesquisa);
        const destinoOK = viagem.viagemDestino.toLowerCase().includes(destinoPesquisa);
        const dataOK = !dataPesquisa || viagem.viagemData === dataPesquisa;

        if(origemOK && destinoOK && dataOK){
            resultados.push(viagem);
        }

    }

    if(resultados.length === 0){
        listaResultados.innerHTML = `<p class= "text-muted" > Não foram encontradas viagens </p>`
    }

    else{
        listaResultados.innerHTML = "";

        for(let i = 0 ; i < resultados.length ; i++){
            apresentaDados(resultados[i] , listaResultados);
        }
    }
}

const formInstituicao = document.querySelector(".contentor-instituicao");

class Instituicao{
    constructor(aDominio , aNome){
        this.dominio = aDominio;
        this.nome = aNome;
    }
}

if(formInstituicao){
    formInstituicao.addEventListener("submit" , (e)=>{
        e.preventDefault();

        const select = document.getElementById("exampleFormControlSelect2");
        const dominio = select.value;
        const nomeInstituicao = select.options[select.selectedIndex].text;
        const instituicao = new Instituicao(dominio , nomeInstituicao);
        localStorage.setItem("instituicaoSelecionada" , JSON.stringify(instituicao));

        const params = new URLSearchParams(window.location.search);
        const modo = params.get("modo");

        if(modo === "login"){
            window.location.href = "login2.html";
        }

        else{
            window.location.href = "criarConta2.html";
        }


    });

}

const formLogin = document.querySelector(".formulario-login");

if(formLogin){
    const spanDominio = document.getElementById("basic-addon2");
    const instituicaoGuardada = JSON.parse(localStorage.getItem("instituicaoSelecionada"));

    if(!instituicaoGuardada){
        window.location.href = "criarConta_login.html?modo=login";
    }
    else{
        const dominioAtual = instituicaoGuardada.dominio;
        spanDominio.textContent = dominioAtual;
        const mensagemLogin = document.getElementById("mensagemLogin");

        formLogin.addEventListener("submit" , (e) =>{
            e.preventDefault();
            const username = document.getElementById("loginUsername").value.trim().toLowerCase();
            const emailInstitucional = username + dominioAtual;
            const password = document.getElementById("inputPassword5").value

            const utilizadores = JSON.parse(localStorage.getItem("utilizadores")) || [];
            let utilizadorEncontrado = null;

            for(let i= 0 ; i < utilizadores.length; i++ ){

                if( (utilizadores[i].emailInstitucional === emailInstitucional)  && (utilizadores[i].password === password) ){
                    utilizadorEncontrado = utilizadores[i];
                    break;
                }
            }

            if(!utilizadorEncontrado){
                mensagemLogin.textContent = "Username ou password incorretos";
                mensagemLogin.className = "mt-2 fw-semibold msg-erro";
                return;
            }

            localStorage.setItem("utilizadorAtual" , JSON.stringify(utilizadorEncontrado));
            localStorage.removeItem("instituicaoSelecionada");
            window.location.href = "paginaPrincipal.html";
        });

        formLogin.addEventListener("input" , () =>{
            mensagemLogin.textContent = "";
        });
    }
}

class Utilizador{
    constructor(aUsername , emailInstitucional , aPassword , aTelefone , emailPrincipal , aInstituicao){
        this.id = crypto.randomUUID();
        this.username = aUsername;
        this.emailInstitucional = emailInstitucional;
        this.password = aPassword;
        this.telefone = aTelefone;
        this.emailPrincipal = emailPrincipal;
        this.instituicao = aInstituicao;
    }
}


function gerarCodigoVerificacao(){
    return Math.floor(100000 + Math.random() * 900000).toString();
}

function servicoExternoEnviarCodigo(emailDestino, codigo) {
    alert(`[Simulação - Serviço de E-mail]\nPara: ${emailDestino}\nO teu código de verificação é: ${codigo}`);
}

function validarPassword(password){
    const validacao = {
        valida: false,
        mensagem: ""
    }
    if(password.length < 8 || password.length > 20){
        validacao.mensagem = "A password tem de conter entre 8 a 20 caracteres";
        return validacao;
    }

    if(/\s/.test(password)){
        validacao.mensagem = "A password não pode conter espaços";
        return validacao;
    }

    if(/\p{Extended_Pictographic}/u.test(password)){
        validacao.mensagem = "A password não pode conter emojis";
        return validacao;
    }
    if(!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)){
        validacao.mensagem = "A password tem de conter pelo menos uma letra e um número";
        return validacao;
    }

    validacao.valida = true;
    return validacao;
}

const formCriarConta = document.querySelector(".formulario-criarConta");
if(formCriarConta){

    const spanDominio = document.getElementById("basic-addon2");
    const instituicaoGuardada = JSON.parse(localStorage.getItem("instituicaoSelecionada"));
    if(!instituicaoGuardada){
        window.location.href = "criarConta_login.html";
    }
    else{
        const dominioAtual = instituicaoGuardada.dominio;
        const nomeInstitucionalAtual = instituicaoGuardada.nome;
        spanDominio.textContent = dominioAtual;

        const mensagemCriarConta = document.getElementById("mensagemCriarConta");
        const confirmarBlock = document.getElementById("confirmarPassword-block");

        formCriarConta.addEventListener("submit" , (e) =>{
            e.preventDefault();

            const username = document.getElementById("username").value.trim().toLowerCase();
            const emailInstitucional = username + dominioAtual;
            const password = document.getElementById("inputPassword5").value;
            const confirmarPassword = document.getElementById("inputPassword6").value;
            const telefone = document.getElementById("telefone").value.trim();
            const emailPrincipal = document.getElementById("emailPrincipal").value.trim();

            const validacaoPass = validarPassword(password);

            if(!validacaoPass.valida){
                mensagemCriarConta.textContent = validacaoPass.mensagem;
                mensagemCriarConta.className = "form-text msg-erro";
                return;
            }

            if(password != confirmarPassword){
                confirmarBlock.textContent = "As passwords não coincidem!";
                confirmarBlock.className = "form-text msg-erro";
                return;
            }

            else{
                confirmarBlock.textContent = "";
            }

            if(!/^[0-9]{9}$/.test(telefone)){
                mensagemCriarConta.textContent = "O número de telefone tem de conter 9 digítos";
                mensagemCriarConta.className = "mt-2 fw-semibold msg-erro";
                return;
            }

            if (!/^9[1236][0-9]{7}$/.test(telefone)) {
                mensagemCriarConta.textContent = "O número de telefone deve ter 9 dígitos e começar por 91, 92, 93 ou 96.";
                mensagemCriarConta.className = "mt-2 fw-semibold msg-erro";
                return;
            }

            const utilizadores = JSON.parse(localStorage.getItem("utilizadores")) || [];

            for(let i = 0 ; i < utilizadores.length ; i++){

                if(utilizadores[i].emailInstitucional === emailInstitucional){
                    mensagemCriarConta.textContent = "Já existe uma conta registada com este email.";
                    mensagemCriarConta.className = "mt-2 fw-semibold msg-erro";
                    return;
                }
            }

            const codigo = gerarCodigoVerificacao();
            const expira = Date.now() + 60 * 1000;

            const utilizadorPendente = {
                pendenteUsername : username,
                pendenteEmailInstitucional: emailInstitucional,
                pendentePassword: password,
                pendenteTelefone : telefone , 
                pendenteEmailPrincipal: emailPrincipal,
                pendenteInstituicao: new Instituicao(dominioAtual , nomeInstitucionalAtual) ,
                pendenteCodigo: codigo , 
                pendenteTempo: expira
            };

            localStorage.setItem("registoPendente" , JSON.stringify(utilizadorPendente));
            servicoExternoEnviarCodigo(emailPrincipal , codigo);
            window.location.href = "criarContaValidacao.html";

        });
    }  
}

const contentorValidacao = document.querySelector(".contentor-validacao");

if(contentorValidacao){
    const emailDestino = document.getElementById("emailDestino");
    const otpInput = document.getElementById("otpInput");
    const contadorTempo = document.getElementById("contadorTempo");
    const mensagemCodigo = document.getElementById("mensagemCodigo");
    const linkReenviar = document.getElementById("linkReenviarCodigo");

    const pendente = JSON.parse(localStorage.getItem("registoPendente"));

    if(!pendente){
        contentorValidacao.innerHTML = `<p class="msg-erro fw-semibold">Nenhum registo encontrado </p>`;

    }

    else{
        emailDestino.textContent = pendente.pendenteEmailPrincipal;

        let intervaloContador = null;
        function iniciarContador(expiraEm){
            if(intervaloContador){
                clearInterval(intervaloContador);
            }

            function atualizar(){
                const restanteMilisegundos = expiraEm - Date.now();
                if(restanteMilisegundos <= 0){
                    clearInterval(intervaloContador);
                    contadorTempo.textContent = "Tempo esgotado! Clica em Reenviar Código.";
                    contadorTempo.className = "fw-bold msg-erro";
                    return;
                }

                const segundos = Math.ceil(restanteMilisegundos / 1000);
                contadorTempo.textContent = `Tem ${segundos} segundos para introduzir o código`;
                contadorTempo.className = "fw-bold";
            }

            atualizar();
            intervaloContador = setInterval(atualizar , 1000);
        }
        iniciarContador(pendente.pendenteTempo);

        otpInput.addEventListener( "input" , () => {
            otpInput.value = otpInput.value.replace(/\D/g , "");

            if(otpInput.value.length === 6){
                const dadosAtuais = JSON.parse(localStorage.getItem("registoPendente"));

                if(!dadosAtuais || Date.now() > dadosAtuais.pendenteTempo){
                    mensagemCodigo.textContent = "O código expirou! Clica em Reenviar Código.";
                    mensagemCodigo.className = "mt-2 fw-semibold msg-erro";
                    return;
                }

                if (otpInput.value !== dadosAtuais.pendenteCodigo) {
                    mensagemCodigo.textContent = "Código inválido. Tenta novamente.";
                    mensagemCodigo.className = "mt-2 fw-semibold msg-erro";
                    otpInput.value = "";
                    return;
                }

                const utilizadores = JSON.parse(localStorage.getItem("utilizadores")) || [];
                const novoUtilizador = new Utilizador(
                    dadosAtuais.pendenteUsername,
                    dadosAtuais.pendenteEmailInstitucional,
                    dadosAtuais.pendentePassword,
                    dadosAtuais.pendenteTelefone,
                    dadosAtuais.pendenteEmailPrincipal,
                    dadosAtuais.pendenteInstituicao
                );
                utilizadores.push(novoUtilizador);
                localStorage.setItem("utilizadores", JSON.stringify(utilizadores));
                localStorage.setItem("utilizadorAtual", JSON.stringify(novoUtilizador));
                localStorage.removeItem("registoPendente");
                localStorage.removeItem("instituicaoSelecionada");
                if (intervaloContador){
                    clearInterval(intervaloContador);
                } 

                alert("Conta criada e verificada com sucesso!");
                window.location.href = "paginaPrincipal.html";
            }
        });

        linkReenviar.addEventListener("click", (e) => {
            e.preventDefault();
            const dadosAtuais = JSON.parse(localStorage.getItem("registoPendente"));
            if (!dadosAtuais) return;

            dadosAtuais.pendenteCodigo = gerarCodigoVerificacao();
            dadosAtuais.pendenteTempo = Date.now() + 60 * 1000;
            localStorage.setItem("registoPendente", JSON.stringify(dadosAtuais));

            otpInput.value = "";
            mensagemCodigo.textContent = "";
            servicoExternoEnviarCodigo(dadosAtuais.pendenteEmailPrincipal, dadosAtuais.pendenteCodigo);
            iniciarContador(dadosAtuais.pendenteTempo);
        });
    }
}




const btnLogout = document.getElementById("btnLogout");
const nomeHeader = document.getElementById("nomeUtilizadorHeader");

if(utilizadorAtual && nomeHeader){
    nomeHeader.textContent = utilizadorAtual.username;
}

if(btnLogout){
    btnLogout.addEventListener("click" , (e) =>{
        e.preventDefault();
        localStorage.removeItem("utilizadorAtual");
        window.location.href="paginaConta.html";
    });
}
