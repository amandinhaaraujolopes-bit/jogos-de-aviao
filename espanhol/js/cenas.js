// Roteiro. Cada opção: [pontos (2 = certeira, 1 = passa, 0 = mico), espanhol, português, reação, reação em português, dica].
// Mudou alguma fala em espanhol? É preciso gerar os áudios de novo (veja README.md).
export const CENAS = [
  {
    id: 'taxi', nome: 'O táxi sem taxímetro', lugar: 'Aeroporto de Punta Cana, 15h', quem: 'Rafael', papel: 'taxista', voz: 'nico',
    abre: 'Você acabou de pousar. Um senhor de óculos escuros já está com a mão na sua mala. O preço ainda não apareceu na conversa.',
    turnos: [
      { es: '¡Bienvenidos a Punta Cana! ¿Para dónde van, mi gente?', pt: 'Bem-vindos a Punta Cana! Para onde vão, minha gente?', meta: 'Diga que vai ao hotel e pergunte o preço antes de entrar.', ops: [
        [2, 'Vamos al hotel. ¿Cuánto cuesta el viaje?', 'Vamos ao hotel. Quanto custa a corrida?', 'Ah, usted sabe. Cuarenta dólares, con aire acondicionado.', 'Ah, você entende das coisas. Quarenta dólares, com ar-condicionado.', 'Combine o preço antes de entrar: táxi por aqui costuma rodar sem taxímetro.'],
        [1, 'Al hotel, por favor.', 'Ao hotel, por favor.', '¡Claro! Suba, suba. Del precio hablamos después.', 'Claro! Suba, suba. Do preço a gente fala depois.', 'Educado, mas "depois" sai caro. Pergunte: ¿Cuánto cuesta?'],
        [0, '¿Dónde pego el taxi?', 'Onde eu bato no táxi?', '¿Pegarle? ¡No, por favor, que todavía lo estoy pagando!', 'Bater nele? Não, por favor, ainda estou pagando!', 'Pegar em espanhol é bater ou colar. Para pegar um táxi: tomar un taxi.'] ] },
      { es: 'Cuarenta dólares, precio de amigo.', pt: 'Quarenta dólares, preço de amigo.', meta: 'Negocie com charme.', ops: [
        [2, 'Somos amigos nuevos. ¿Me lo deja en treinta?', 'Somos amigos novos. Me faz por trinta?', '¡Ja! Me cae bien. Treinta y cinco, y le pongo bachata.', 'Rá! Gostei de você. Trinta e cinco, e ainda ponho uma bachata.', '¿Me lo deja en...? é a frase de ouro da pechincha.'],
        [1, 'Es muy caro.', 'É muito caro.', 'Caro es el avión. Treinta y ocho, y nos vamos.', 'Caro é o avião. Trinta e oito, e vamos embora.', 'Funciona, mas propor um número funciona melhor.'],
        [0, 'Está bien, no tengo prisa ni dinero.', 'Tudo bem, não tenho pressa nem dinheiro.', 'Entonces la parada de la guagua es por allá.', 'Então o ponto de ônibus é por ali.', 'Guagua é ônibus na República Dominicana.'] ] },
      { es: '¿Es su primera vez en la isla?', pt: 'É sua primeira vez na ilha?', meta: 'Aproveite e peça uma dica de morador.', ops: [
        [2, 'Sí. ¿Dónde comen ustedes, los de aquí?', 'Sim. Onde vocês, daqui, comem?', '¡Esa es la pregunta! Le voy a dar el nombre de un sitio sin turistas.', 'Essa é a pergunta! Vou te dar o nome de um lugar sem turista.', 'Los de aquí são as pessoas do lugar. Abre portas.'],
        [1, 'Sí, primera vez.', 'Sim, primeira vez.', 'Pues prepárese, porque nadie viene una sola vez.', 'Então se prepare, porque ninguém vem uma vez só.', 'Certo, mas você perdeu a chance de uma dica boa.'],
        [0, 'Sí, estoy muy embarazada.', 'Sim, estou muito grávida.', '¿Embarazada? ¡Felicidades! Entonces voy despacito.', 'Grávida? Parabéns! Então vou devagarinho.', 'Embarazada é grávida. Para vergonha: me da vergüenza.'] ] },
      { es: 'Llegamos. ¿Necesita algo más?', pt: 'Chegamos. Precisa de mais alguma coisa?', meta: 'Combine a volta para o aeroporto.', ops: [
        [2, '¿Me puede recoger el domingo a las diez?', 'Pode me buscar no domingo às dez?', 'A las diez en punto. Hora dominicana, pero en punto.', 'Às dez em ponto. Hora dominicana, mas em ponto.', 'Recoger é buscar alguém. Guarde essa.'],
        [1, '¿Tiene una tarjeta?', 'Tem um cartão?', 'Tengo algo mejor: WhatsApp.', 'Tenho coisa melhor: WhatsApp.', 'Boa. Para já combinar: ¿Me puede recoger...?'],
        [0, 'Sí, me puede cargar en el colo.', 'Sim, pode me carregar no colo.', 'Mi amor, la maleta sí. A usted no.', 'Meu bem, a mala, sim. Você, não.', 'Colo não existe nesse sentido. Seria cargar en brazos.'] ] },
    ],
  },
  {
    id: 'hotel', nome: 'O quarto com vista', lugar: 'Recepção do resort, 16h', quem: 'Yuderka', papel: 'recepcionista', voz: 'clara',
    abre: 'A recepcionista já ouviu todas as histórias possíveis. Você quer vista para o mar e pagou vista para o estacionamento.',
    turnos: [
      { es: 'Buenas tardes, bienvenidos. ¿Tienen reservación?', pt: 'Boa tarde, bem-vindos. Têm reserva?', meta: 'Confirme a reserva.', ops: [
        [2, 'Buenas tardes. Sí, a nombre de Silva.', 'Boa tarde. Sim, em nome de Silva.', 'Perfecto, aquí la tengo. Dos personas, siete noches.', 'Perfeito, aqui está. Duas pessoas, sete noites.', 'A nombre de... serve para hotel, restaurante e passeio.'],
        [1, 'Sí, tengo una reserva.', 'Sim, tenho uma reserva.', 'Muy bien. ¿Y su apellido?', 'Muito bem. E o seu sobrenome?', 'Certo. Apellido é sobrenome, não apelido.'],
        [0, 'Mi apellido es Gatinha.', 'Meu sobrenome é Gatinha.', 'Qué apellido tan... original. No aparece en el sistema.', 'Que sobrenome tão... original. Não aparece no sistema.', 'Apellido é sobrenome. Apelido é apodo.'] ] },
      { es: 'Tienen una habitación con vista al jardín.', pt: 'Vocês têm um quarto com vista para o jardim.', meta: 'Peça vista para o mar sem exigir.', ops: [
        [2, '¿Habrá alguna posibilidad de una con vista al mar?', 'Haveria alguma possibilidade de um com vista para o mar?', 'Déjeme ver qué puedo hacer por ustedes.', 'Deixe eu ver o que posso fazer por vocês.', '¿Habrá alguna posibilidad de...? é o pedido elegante por excelência.'],
        [1, 'Quiero vista al mar.', 'Quero vista para o mar.', 'Usted y los otros doscientos huéspedes, mi amor.', 'Você e os outros duzentos hóspedes, meu bem.', 'Quiero é correto, mas seco. Quisiera já melhora muito.'],
        [0, 'El jardín no tiene ola.', 'O jardim não tem onda.', 'Tiene un pavo real con muy mal carácter. ¿Le sirve?', 'Tem um pavão de péssimo gênio. Serve?', 'Teve graça. Mas quem pede com jeitinho ganha o upgrade.'] ] },
      { es: 'Me queda una en el quinto piso. ¿Una cama grande o dos camas?', pt: 'Tenho uma no quinto andar. Uma cama grande ou duas?', meta: 'Peça a cama grande.', ops: [
        [2, 'Una cama grande, por favor.', 'Uma cama grande, por favor.', 'Muy bien. Y con balcón, por si acaso.', 'Muito bem. E com varanda, por via das dúvidas.', 'Também se diz cama king ou cama matrimonial.'],
        [1, 'La más grande que tenga.', 'A maior que tiver.', 'Me gusta la gente que sabe lo que quiere.', 'Gosto de gente que sabe o que quer.', 'Atrevido e correto. Ela aprovou.'],
        [0, 'Una cama y dos esposas, por favor.', 'Uma cama e duas algemas, por favor.', 'Las esposas no están incluidas, pero respeto el plan.', 'As algemas não estão incluídas, mas respeito o plano.', 'Esposas quer dizer esposas e também algemas. O contexto decide.'] ] },
      { es: 'Aquí tienen la llave. ¿Alguna otra cosa?', pt: 'Aqui está a chave. Mais alguma coisa?', meta: 'Pergunte se dá para sair mais tarde no último dia.', ops: [
        [2, '¿Es posible salir más tarde el último día?', 'É possível sair mais tarde no último dia?', 'Hasta las dos, sin costo. Pero no se lo diga a nadie.', 'Até as duas, sem custo. Mas não conte a ninguém.', 'Também entendem late check-out. Em espanhol, porém, sai mais barato.'],
        [1, '¿A qué hora es la salida?', 'A que horas é a saída?', 'A las once. Pero nadie sale a las once.', 'Às onze. Mas ninguém sai às onze.', 'Boa pergunta. Faltou pedir a exceção.'],
        [0, 'No quiero salir nunca.', 'Não quero sair nunca.', 'Eso dicen todos. Después llega la cuenta.', 'Todos dizem isso. Depois chega a conta.', 'Gramática impecável. Orçamento, nem tanto.'] ] },
    ],
  },
  {
    id: 'bar', nome: 'Vestida de noiva', lugar: 'Bar na areia, 17h', quem: 'Wilkin', papel: 'bartender', voz: 'alex',
    abre: 'Sol baixando, gelo batendo no copo. O bartender atende primeiro quem fala com ele como gente.',
    turnos: [
      { es: '¡Dime a ver! ¿Qué les sirvo?', pt: 'E aí! O que sirvo para vocês?', meta: 'Peça duas cervejas bem geladas, à moda da casa.', ops: [
        [2, 'Dos frías, por favor. Vestidas de novia.', 'Duas geladas, por favor. Vestidas de noiva.', '¡Oye! ¿Y usted es de aquí? Ahí van, blanquitas.', 'Olha só! Você é daqui? Lá vão, branquinhas.', 'Vestida de novia é a garrafa branca de tão gelada. Fría é cerveja.'],
        [1, 'Dos cervezas, por favor.', 'Duas cervejas, por favor.', 'Enseguida. ¿Presidente está bien?', 'Já vai. Presidente está bom?', 'Perfeito e neutro. Presidente é a cerveja mais famosa do país.'],
        [0, 'Dos borrachas, por favor.', 'Duas bêbadas, por favor.', 'A esta hora solo tengo una, y es mi prima.', 'A esta hora só tenho uma, e é minha prima.', 'Borracha é bêbada. A de apagar é goma.'] ] },
      { es: '¿Y no han probado la mamajuana?', pt: 'E vocês não provaram a mamajuana?', meta: 'Pergunte o que tem nela.', ops: [
        [2, 'Todavía no. ¿Qué lleva?', 'Ainda não. O que leva?', 'Ron, vino, miel, y unos palos que no se preguntan.', 'Rum, vinho, mel e umas madeiras que não se pergunta.', '¿Qué lleva? serve para qualquer drinque ou prato.'],
        [1, '¿Es fuerte?', 'É forte?', 'Fuerte no. Sincera.', 'Forte, não. Sincera.', 'Boa. Para saber os ingredientes: ¿Qué lleva?'],
        [0, 'No fumo, gracias.', 'Não fumo, mas agradeço.', '¡No, no! Se bebe. Lo otro no lo vendemos aquí.', 'Não, não! É de beber. O outro a gente não vende aqui.', 'Mamajuana é bebida: rum, vinho tinto, mel, cascas e ervas.'] ] },
      { es: 'Dicen que es un afrodisíaco. Yo tengo siete hijos.', pt: 'Dizem que é afrodisíaco. Eu tenho sete filhos.', meta: 'Aceite, mas só um pouquinho.', ops: [
        [2, 'Entonces póngame solo un chin.', 'Então me sirva só um tiquinho.', '¡Un chin! Ya usted se graduó.', 'Um tiquinho! Pronto, você se formou.', 'Un chin é um pouquinho, bem dominicano. Menor ainda: un chin chin.'],
        [1, 'Un poco, por favor.', 'Um pouco, por favor.', 'Un poco para usted, un poco para la noche.', 'Um pouco para você, um pouco para a noite.', 'Certo. Troque un poco por un chin e ganhe um sorriso.'],
        [0, 'Un vaso grande y un pediatra.', 'Um copo grande e um pediatra.', 'El pediatra es mi hermano. Le hago descuento.', 'O pediatra é meu irmão. Faço desconto.', 'Vaso é copo. Vaso de planta é maceta.'] ] },
      { es: '¿Lo cargo a la habitación?', pt: 'Coloco na conta do quarto?', meta: 'Diga que paga agora e que o troco é dele.', ops: [
        [2, 'No, pago ahora. Quédese con el cambio.', 'Não, pago agora. Fique com o troco.', 'Con gente así, el hielo nunca se acaba.', 'Com gente assim, o gelo nunca acaba.', 'Quédese con el cambio: a frase que garante a próxima rodada.'],
        [1, 'Sí, a la habitación quinientos dos.', 'Sim, no quarto quinhentos e dois.', 'Listo. Mañana la cuenta duele menos.', 'Pronto. Amanhã a conta dói menos.', 'Correto. Confira a nota antes de assinar.'],
        [0, 'Ahorita pago.', 'Mais tarde eu pago.', '¿Ahorita? Aquí eso puede ser en Navidad.', 'Ahorita? Aqui isso pode ser no Natal.', 'Na República Dominicana, ahorita costuma ser mais tarde, não agora.'] ] },
    ],
  },
  {
    id: 'jantar', nome: 'Polvo não é polvo', lugar: 'Restaurante à beira-mar, 21h', quem: 'Altagracia', papel: 'garçonete', voz: 'clara',
    abre: 'Velas, brisa, um cardápio sem tradução. Este é o lugar em que o portunhol mais faz vítimas.',
    turnos: [
      { es: 'Buenas noches. ¿Mesa para dos?', pt: 'Boa noite. Mesa para dois?', meta: 'Peça uma mesa mais reservada.', ops: [
        [2, 'Sí. Una mesa tranquila, si es posible.', 'Sim. Uma mesa tranquila, se possível.', 'La del rincón. Ahí no llega ni el wifi.', 'A do canto. Lá não chega nem o wi-fi.', 'Si es posible transforma qualquer ordem em pedido.'],
        [1, 'Sí, para dos.', 'Sim, para dois.', 'Síganme, por aquí.', 'Me sigam, por aqui.', 'Certo. Acrescente: cerca del mar, perto do mar.'],
        [0, 'Una mesa bien escondida.', 'Uma mesa bem escondida.', '¿Escondida de quién? No me diga. Mejor no saber.', 'Escondida de quem? Não me diga. Melhor não saber.', 'Compreensível, mas soa a crime. Tranquila ou apartada.'] ] },
      { es: '¿Ya saben qué van a pedir?', pt: 'Já sabem o que vão pedir?', meta: 'Você quer o polvo grelhado.', ops: [
        [2, 'Quisiera el pulpo a la parrilla.', 'Eu gostaria do polvo grelhado.', 'Excelente. Llegó esta mañana.', 'Excelente. Chegou hoje de manhã.', 'Quisiera é o "eu gostaria": sempre cai bem.'],
        [1, '¿Qué me recomienda?', 'O que me recomenda?', 'El pulpo. Y no lo digo por el precio.', 'O polvo. E não digo pelo preço.', 'Pergunta de quem come bem em qualquer país.'],
        [0, 'Quiero un polvo.', 'Quero uma rapidinha.', 'Eh... eso no está en el menú.', 'É... isso não está no cardápio.', 'Pulpo é o bicho. Polvo é pó, e echar un polvo é sexo. O clássico dos clássicos.'] ] },
      { es: '¿Qué tal la comida?', pt: 'Que tal a comida?', meta: 'Elogie.', ops: [
        [2, 'Exquisita. Felicite al chef.', 'Deliciosa. Dê os parabéns ao chef.', 'Se lo digo ahora mismo. Se va a poner insoportable.', 'Digo agora mesmo. Ele vai ficar insuportável.', 'Exquisito é delicioso. Esquisito é raro.'],
        [1, 'Muy rica, gracias.', 'Muito gostosa, valeu.', 'Me alegro mucho.', 'Fico muito feliz.', 'Rica para comida, sempre. Para pessoas, é cantada.'],
        [0, 'Es muy rara.', 'É muito estranha.', '¿Rara? Era la receta de mi abuela.', 'Estranha? Era a receita da minha avó.', 'Raro é estranho. E carne pouco passada é poco hecha.'] ] },
      { es: '¿Les traigo algo más?', pt: 'Trago mais alguma coisa?', meta: 'Peça a conta e pergunte do serviço.', ops: [
        [2, 'La cuenta, por favor. ¿La propina está incluida?', 'A conta, por favor. A gorjeta está incluída?', 'El diez por ciento, sí. Lo demás es cariño.', 'Os dez por cento, sim. O resto é carinho.', 'A conta costuma ter 10% de serviço e 18% de imposto. Deixar algo a mais é gentileza.'],
        [1, 'La cuenta, por favor.', 'A conta, por favor.', 'Enseguida se la traigo.', 'Já trago.', 'Perfeito. Só confira se o serviço já está ali.'],
        [0, 'Una propina, por favor.', 'Uma gorjeta, por favor.', '¿Que yo se la dé a usted? ¡Qué confianza!', 'Eu dar para você? Que abuso!', 'Propina é gorjeta. Suborno é soborno.'] ] },
    ],
  },
  {
    id: 'praia', nome: 'Preço de turista', lugar: 'Praia de Bávaro, 11h', quem: 'Chelo', papel: 'vendedor', voz: 'nico',
    abre: 'Ele tem pulseiras, charutos, óculos e uma resposta para tudo. Você tem uma toalha e a sua dignidade.',
    turnos: [
      { es: '¡Venga, venga! Mirar es gratis.', pt: 'Venha, venha! Olhar é grátis.', meta: 'Recuse sem grosseria.', ops: [
        [2, 'Gracias, quizás más tarde.', 'Agradeço, talvez mais tarde.', 'Más tarde sube el precio, pero aquí espero.', 'Mais tarde o preço sobe, mas eu espero.', 'Quizás é talvez. Recusa macia, sorriso intacto.'],
        [1, 'No, gracias.', 'Não, valeu.', 'Eso dijo la primera vez que se enamoró.', 'Foi o que disse na primeira vez que se apaixonou.', 'Claro e educado. Repita quantas vezes precisar.'],
        [0, 'Solo estoy mirando a usted.', 'Só estou olhando para você.', 'Ay, mi madre. Eso no es gratis.', 'Ai, minha mãe. Isso não é grátis.', 'Para "só estou olhando": solo estoy mirando. Sem o usted.'] ] },
      { es: 'Esta pulsera es de larimar, original.', pt: 'Esta pulseira é de larimar, original.', meta: 'Pergunte o preço com cara de quem não se importa.', ops: [
        [2, 'Es bonita. ¿A cómo está?', 'É bonita. Quanto está?', 'Para usted, cincuenta dólares.', 'Para você, cinquenta dólares.', '¿A cómo está? é "quanto está?", bem de feira. Larimar é a pedra azul do país.'],
        [1, '¿Cuánto cuesta?', 'Quanto custa?', 'Sesenta. Pero siéntese, no se me asuste.', 'Sessenta. Mas sente-se, não se assuste.', 'Correto. O preço de abertura é só uma sugestão.'],
        [0, '¡Me encanta, la necesito!', 'Amei, preciso dela!', 'Entonces son cien.', 'Então são cem.', 'Espanhol nota dez, negociação nota zero.'] ] },
      { es: 'Cincuenta, y pierdo dinero.', pt: 'Cinquenta, e perco dinheiro.', meta: 'Ofereça bem menos, com classe.', ops: [
        [2, 'Le doy veinte, y ganamos los dos.', 'Dou vinte, e ganhamos os dois.', 'Veinticinco. Y me voy llorando.', 'Vinte e cinco. E vou embora chorando.', 'Le doy... é "eu dou...". Diga o número e espere em silêncio.'],
        [1, '¿Es su último precio?', 'É o seu último preço?', 'El último no. El penúltimo.', 'O último, não. O penúltimo.', 'Boa abertura. Ofereça um número em seguida.'],
        [0, 'Pago lo que usted quiera.', 'Pago o que você quiser.', '¡Mamá, vendí la casa!', 'Mãe, vendi a casa!', 'Frase para guardar a sete chaves. Nunca use.'] ] },
      { es: 'Está bien, veinticinco. ¿Trato hecho?', pt: 'Está bem, vinte e cinco. Negócio fechado?', meta: 'Feche se ele incluir mais uma coisa.', ops: [
        [2, 'Trato hecho, si me regala una foto.', 'Fechado, se me der uma foto de presente.', '¡Con esta cara, dos fotos!', 'Com esta cara, duas fotos!', 'Regalar é dar de presente. Trato hecho fecha o negócio.'],
        [1, 'Trato hecho.', 'Negócio fechado.', 'Un placer hacer negocios con usted.', 'Um prazer fazer negócios com você.', 'Perfeito. Sempre dá para pedir um agradinho junto.'],
        [0, 'Voy a pensarlo un rato.', 'Vou pensar um pouco.', 'Piénselo. Yo aquí envejezco.', 'Pense. Eu envelheço aqui.', 'Un rato é um tempinho. O roedor é ratón ou rata.'] ] },
    ],
  },
  {
    id: 'barco', nome: 'Open bar em alto-mar', lugar: 'Píer, 9h', quem: 'Capitán Nelson', papel: 'dono do catamarã', voz: 'alex',
    abre: 'Um catamarã, música alta às nove da manhã e um capitão que chama todo mundo de campeão.',
    turnos: [
      { es: '¡Campeones! ¿Listos para la isla Saona?', pt: 'Campeões! Prontos para a ilha Saona?', meta: 'Pergunte o que está incluído.', ops: [
        [2, '¡Listos! ¿Qué incluye el paseo?', 'Prontos! O que o passeio inclui?', 'Almuerzo, bebida y mis canciones. Lo último no se puede quitar.', 'Almoço, bebida e as minhas músicas. O último não dá para tirar.', '¿Qué incluye? antes de pagar qualquer passeio.'],
        [1, '¿Hay bebida?', 'Tem bebida?', '¿Que si hay? El barco flota en ron.', 'Se tem? O barco flutua em rum.', 'Prioridades claras. Pergunte também do almoço.'],
        [0, 'Sí, estoy pronto en dos horas.', 'Sim, fico pronto em duas horas.', 'En dos horas ya vamos por la segunda botella.', 'Em duas horas já estaremos na segunda garrafa.', 'Pronto é logo, cedo. Para "estou pronto": estoy listo, ou lista.'] ] },
      { es: '¿Alguien se marea?', pt: 'Alguém enjoa?', meta: 'Diga que enjoa um pouco e peça ajuda.', ops: [
        [2, 'Un poco. ¿Tiene algo para el mareo?', 'Um pouco. Tem algo para enjoo?', 'Pastilla, y siéntese atrás mirando el horizonte.', 'Comprimido, e sente-se atrás, olhando o horizonte.', 'Mareo é enjoo e também tontura.'],
        [1, 'Sí, me mareo.', 'Sim, eu enjoo.', 'Tranquilidad. Atrás se mueve menos.', 'Calma. Atrás balança menos.', 'Certo. Complete: ¿Tiene algo para...?'],
        [0, 'Solo cuando veo la cuenta.', 'Só quando vejo a conta.', 'Entonces la cuenta se la doy en tierra.', 'Então a conta eu dou em terra firme.', 'Humor aprovado. Mas tome o comprimido antes.'] ] },
      { es: 'Ahora paramos en la piscina natural. ¿Saben nadar?', pt: 'Agora paramos na piscina natural. Sabem nadar?', meta: 'Peça um colete e pergunte da profundidade.', ops: [
        [2, 'Sí, pero deme un chaleco. ¿Es profundo?', 'Sim, mas me dê um colete. É fundo?', 'Le llega a la cintura. El ron le llega más arriba.', 'Chega na cintura. O rum chega mais acima.', 'Chaleco é colete. Profundo ou hondo, os dois valem.'],
        [1, 'Sí, sé nadar.', 'Sim, sei nadar.', '¡Pues al agua!', 'Então para a água!', 'Certo. Mas depois do open bar, peça o chaleco.'],
        [0, 'Yo no nado nada.', 'Eu não nado nada.', '¡Eso es un poema! Póngase el chaleco, poeta.', 'Isso é um poema! Vista o colete, poeta.', 'Nada é nada e também é do verbo nadar. Trocadilho legítimo.'] ] },
      { es: '¡Última ronda antes de volver!', pt: 'Última rodada antes de voltar!', meta: 'Brinde.', ops: [
        [2, '¡Salud! Por los que se quedaron trabajando.', 'Saúde! Pelos que ficaram trabalhando.', '¡Pobrecitos! ¡Salud, campeones!', 'Coitadinhos! Saúde, campeões!', '¡Salud! para brindar e também quando alguém espirra.'],
        [1, '¡Salud!', 'Saúde!', '¡Salud, amor y dinero!', 'Saúde, amor e dinheiro!', 'A versão completa: Salud, amor y dinero, y tiempo para gastarlo.'],
        [0, 'Agua, por favor. Estoy cansadísimo.', 'Água, por favor. Estou exausto.', 'Agua para el abuelo, ¡y música suave!', 'Água para o vovô, e música suave!', 'O sufixo -ísimo exagera tudo: carísimo, buenísimo. Para mulher, cansadísima.'] ] },
    ],
  },
  {
    id: 'balada', nome: 'Bachata a dois', lugar: 'Clube em Bávaro, 1h', quem: 'Marcos', papel: 'dançarino da casa', voz: 'alex',
    abre: 'Luz baixa, bachata tocando. Alguém se aproxima com muita confiança e nenhum plano B.',
    turnos: [
      { es: 'Con permiso. ¿Bailamos?', pt: 'Com licença. Vamos dançar?', meta: 'Aceite, avisando que você está aprendendo.', ops: [
        [2, 'Con gusto, pero voy aprendiendo.', 'Com prazer, mas estou aprendendo.', 'Mejor. Los que saben mucho pisan más fuerte.', 'Melhor. Quem sabe muito pisa mais forte.', 'Con gusto é "com prazer", para aceitar qualquer convite.'],
        [1, 'No sé bailar.', 'Não sei dançar.', 'Nadie sabe. Solo que aquí no se nota.', 'Ninguém sabe. Só que aqui não se nota.', 'Honesto. Se quiser tentar: enséñame, me ensina.'],
        [0, 'Sí, pero cobro por hora.', 'Sim, mas cobro por hora.', '¡Y yo que venía a pedir rebaja!', 'E eu que vinha pedir desconto!', 'Rebaja é desconto. A piada funciona, use com moderação.'] ] },
      { es: '¿Y qué hace alguien como tú por aquí?', pt: 'E o que alguém como você faz por aqui?', meta: 'Responda com humor e deixe claro que veio com alguém.', ops: [
        [2, 'Vine con mi pareja, a gastar los ahorros.', 'Vim com meu par, gastar as economias.', '¡Qué buena inversión! Que venga a bailar también.', 'Que bom investimento! Que venha dançar também.', 'Mi pareja serve para namoro, casamento e qualquer gênero.'],
        [1, 'Estoy de vacaciones.', 'Estou de férias.', 'Se nota. Tienes cara de no saber qué día es.', 'Dá para notar. Você tem cara de não saber que dia é.', 'De vacaciones, sempre no plural.'],
        [0, 'Me perdí buscando el baño.', 'Eu me perdi procurando o banheiro.', 'El baño es al fondo. Pero la noche es por aquí.', 'O banheiro é no fundo. Mas a noite é por aqui.', 'Al fondo é lá no fundo. Vai ouvir muito.'] ] },
      { es: 'Me gustas. ¿Me das tu número?', pt: 'Gostei de você. Me dá seu número?', meta: 'Recuse com firmeza e elegância.', ops: [
        [2, 'Me halaga, pero no. Que disfrutes la noche.', 'Que honra, mas não. Aproveite a noite.', 'Con esa elegancia, hasta el no me gustó.', 'Com essa elegância, até do não eu gostei.', 'Que disfrutes encerra a conversa com classe.'],
        [1, 'No, gracias.', 'Não, valeu.', 'Entendido. Un placer, de verdad.', 'Entendido. Um prazer, de verdade.', 'Não é frase completa em qualquer idioma. Se insistirem: Ya dije que no.'],
        [0, 'Sí: nueve, uno, uno.', 'Sim: nove, um, um.', '¡Ay! Ese número ya lo tengo.', 'Ai! Esse número eu já tenho.', '911 é o número de emergência também na República Dominicana.'] ] },
      { es: 'Bueno, ¿una última canción?', pt: 'Bom, uma última música?', meta: 'Diga que já vai embora, mas gostou.', ops: [
        [2, 'Ya nos vamos, pero la pasamos muy bien.', 'Já vamos, mas nos divertimos muito.', 'Entonces vuelvan mañana. Aquí siempre es la última.', 'Então voltem amanhã. Aqui é sempre a última.', 'Pasarla bien é se divertir. La pasé muy bien: me diverti muito.'],
        [1, 'La última y nos vamos.', 'A última e vamos embora.', 'Eso dijimos hace cuatro canciones.', 'Dissemos isso há quatro músicas.', 'La última y nos vamos: a mentira universal das festas.'],
        [0, 'Mis pies presentaron la renuncia.', 'Meus pés pediram demissão.', 'Dígales que aquí no se aceptan renuncias.', 'Diga a eles que aqui não se aceita demissão.', 'Renuncia é pedido de demissão. Despido é quando mandam embora.'] ] },
    ],
  },
  {
    id: 'quarto', nome: 'Há um bicho no quarto', lugar: 'Quarto 502, 2h da manhã', quem: 'Yuderka', papel: 'recepção, ao telefone', voz: 'clara',
    abre: 'O ar parou, a toalha sumiu e há algo com pernas na parede. Hora de ligar para a recepção.',
    turnos: [
      { es: 'Recepción, buenas noches. ¿En qué le puedo ayudar?', pt: 'Recepção, boa noite. Em que posso ajudar?', meta: 'O ar-condicionado parou.', ops: [
        [2, 'El aire acondicionado no funciona.', 'O ar-condicionado não funciona.', 'Le mando al técnico ahora mismo.', 'Mando o técnico agora mesmo.', 'No funciona resolve quase todo problema de hotel.'],
        [1, 'Hace mucho calor en la habitación.', 'Está muito calor no quarto.', '¿Por el aire, o por otra razón?', 'Por causa do ar ou por outro motivo?', 'Certo, mas ambíguo às duas da manhã. Diga o que quebrou.'],
        [0, 'Estoy muy caliente.', 'Estou com muito tesão.', 'Para eso no tenemos técnico.', 'Para isso não temos técnico.', 'Para calor: tengo calor. Estoy caliente tem outro sentido.'] ] },
      { es: 'Muy bien. ¿Algo más?', pt: 'Muito bem. Mais alguma coisa?', meta: 'Há um inseto na parede.', ops: [
        [2, 'Sí, hay un insecto enorme en la pared.', 'Sim, há um inseto enorme na parede.', '¿Enorme como una cucaracha, o como un perro?', 'Enorme como uma barata ou como um cachorro?', 'Cucaracha é barata. Barata, em espanhol, é algo de preço baixo.'],
        [1, 'Hay una cucaracha.', 'Há uma barata.', 'No se preocupe, ella también está de vacaciones.', 'Não se preocupe, ela também está de férias.', 'Vocabulário útil nos trópicos.'],
        [0, 'Hay un bicho grande en mi cama.', 'Há um... "bicho" grande na minha cama.', 'Eh... ¿felicidades?', 'É... parabéns?', 'Em parte do Caribe, bicho é gíria para pênis. Diga insecto.'] ] },
      { es: 'Va una persona para allá. ¿Necesita toallas?', pt: 'Está indo uma pessoa aí. Precisa de toalhas?', meta: 'Peça duas toalhas e outro travesseiro.', ops: [
        [2, 'Sí, dos toallas y otra almohada, por favor.', 'Sim, duas toalhas e outro travesseiro, por favor.', 'Anotado. Diez minutos.', 'Anotado. Dez minutos.', 'Almohada é travesseiro. Almofada é cojín.'],
        [1, 'Sí, toallas.', 'Sim, toalhas.', '¿Cuántas? ¿Dos, o para todo el equipo?', 'Quantas? Duas ou para o time inteiro?', 'Certo. Dê o número e um por favor.'],
        [0, 'Sí, y un travesaño.', 'Sim, e uma trave de gol.', '¿Va a jugar fútbol a esta hora?', 'Vai jogar futebol a esta hora?', 'Travesaño é o travessão do gol. Travesseiro é almohada.'] ] },
      { es: '¿Los despierto mañana?', pt: 'Acordo vocês amanhã?', meta: 'Peça que ninguém incomode vocês.', ops: [
        [2, 'No. Que nadie nos moleste, por favor.', 'Não. Que ninguém nos incomode, por favor.', 'Ni el sol, si puedo evitarlo.', 'Nem o sol, se eu puder evitar.', 'Molestar é só incomodar. No molestar é a placa da porta.'],
        [1, 'A las once, por favor.', 'Às onze, por favor.', 'A las once se acaba el desayuno. ¿De verdad?', 'Às onze acaba o café da manhã. É sério?', 'Certo. Desayuno é café da manhã. Priorize.'],
        [0, 'Solo si hay un incendio.', 'Só se houver um incêndio.', '¿Grande o pequeño?', 'Grande ou pequeno?', 'Frase perfeita. A Yuderka só quer os detalhes.'] ] },
    ],
  },
  {
    id: 'farmacia', nome: 'A manhã seguinte', lugar: 'Farmácia, meio-dia', quem: 'Doña Mercedes', papel: 'farmacêutica', voz: 'clara',
    abre: 'Ontem você brindou aos que ficaram trabalhando. Hoje eles estão melhores do que você.',
    turnos: [
      { es: 'Buenas. Uy, qué cara. ¿Qué le pasó?', pt: 'Bom dia. Ui, que cara. O que houve?', meta: 'Confesse a ressaca.', ops: [
        [2, 'Tengo una resaca terrible.', 'Estou com uma ressaca terrível.', '¿Mamajuana? Siempre es la mamajuana.', 'Mamajuana? É sempre a mamajuana.', 'Tengo + problema: tengo resaca, tengo fiebre, tengo tos.'],
        [1, 'Me duele la cabeza.', 'Estou com dor de cabeça.', 'La cabeza y el orgullo, me parece.', 'A cabeça e o orgulho, me parece.', 'Me duele... serve para qualquer parte do corpo.'],
        [0, 'Anoche yo era joven.', 'Ontem à noite eu era jovem.', 'Y hoy es paciente. Siéntese ahí.', 'E hoje é paciente. Sente-se ali.', 'Anoche é ontem à noite, numa palavra só.'] ] },
      { es: '¿Tiene alergia a algún medicamento?', pt: 'Tem alergia a algum medicamento?', meta: 'Diga que não e pergunte como tomar.', ops: [
        [2, 'No. ¿Cada cuántas horas lo tomo?', 'Não. De quantas em quantas horas eu tomo?', 'Cada ocho horas, con comida. Comida, no ron.', 'A cada oito horas, com comida. Comida, não rum.', '¿Cada cuántas horas? é essencial. Se tiver alergia: Tengo alergia a...'],
        [1, 'No, a ninguno.', 'Não, a nenhum.', 'Perfecto. Una pastilla y mucha agua.', 'Perfeito. Um comprimido e muita água.', 'Certo. Pergunte também a dose.'],
        [0, 'Solo a los lunes.', 'Só às segundas-feiras.', 'Para eso no hay vacuna, mi amor.', 'Para isso não há vacina, meu bem.', 'Lunes é segunda. Se tiver alergia de verdade, diga sério.'] ] },
      { es: 'Y esa espalda está roja. ¿No usó protector?', pt: 'E essas costas estão vermelhas. Não usou protetor?', meta: 'Peça algo para a queimadura.', ops: [
        [2, 'Me quemé. ¿Tiene una crema para el sol?', 'Eu me queimei. Tem um creme para o sol?', 'Esta de sábila. Y sombra, que también es gratis.', 'Este de babosa. E sombra, que também é grátis.', 'Me quemé: eu me queimei. Sábila é babosa, aloe vera.'],
        [1, 'Se me olvidó.', 'Esqueci.', 'Al sol no se le olvida nada.', 'O sol não esquece nada.', 'Se me olvidó: a desculpa mais usada da língua espanhola.'],
        [0, 'Me gusta el color camarón.', 'Gosto da cor camarão.', 'Pues ya casi está para servir con limón.', 'Pois já está quase no ponto de servir com limão.', 'Camarón é camarão. Você, no caso.'] ] },
      { es: 'Son ochocientos pesos. ¿Efectivo o tarjeta?', pt: 'São oitocentos pesos. Dinheiro ou cartão?', meta: 'Pague com cartão e peça recibo.', ops: [
        [2, 'Con tarjeta. ¿Me da un recibo?', 'Com cartão. Me dá um recibo?', 'Claro. Y hoy, solo agua de coco.', 'Claro. E hoje, só água de coco.', 'Efectivo é dinheiro vivo. Tarjeta é cartão.'],
        [1, 'En efectivo.', 'Em dinheiro.', 'Gracias. Que se mejore, y que no se repita.', 'Obrigada. Melhoras, e que não se repita.', 'Certo. Peça o recibo se precisar do seguro viagem.'],
        [0, 'Ponga también una cerveza.', 'Ponha também uma cerveja.', '¡Fuera de mi farmacia!', 'Fora da minha farmácia!', 'Coragem linguística. Doña Mercedes não perdoa.'] ] },
    ],
  },
  {
    id: 'cassino', nome: 'Tudo no vermelho', lugar: 'Cassino do hotel, 23h', quem: 'Joaquín', papel: 'crupiê', voz: 'nico',
    abre: 'Feltro verde, gelo no copo e um crupiê que nunca mostra o que pensa. A noite perfeita para fingir que você sabe o que faz.',
    turnos: [
      { es: 'Buenas noches. ¿Van a jugar?', pt: 'Boa noite. Vão jogar?', meta: 'Pergunte a aposta mínima.', ops: [
        [2, 'Quizás. ¿Cuál es la apuesta mínima?', 'Talvez. Qual é a aposta mínima?', 'Diez dólares. La máxima, su matrimonio.', 'Dez dólares. A máxima, o seu casamento.', 'Apuesta é aposta. Perguntar o mínimo é sinal de quem sabe.'],
        [1, 'Sí, quiero jugar.', 'Sim, quero jogar.', 'Me gusta la decisión. Tome asiento.', 'Gosto da decisão. Sente-se.', 'Certo. Mas pergunte o mínimo antes de sentar.'],
        [0, '¿Aceptan cupones?', 'Aceitam cupons?', 'Aceptamos sueños rotos y dólares.', 'Aceitamos sonhos desfeitos e dólares.', 'Aceptan... serve de verdade: ¿Aceptan tarjeta?'] ] },
      { es: 'Hagan sus apuestas.', pt: 'Façam suas apostas.', meta: 'Aposte vinte no vermelho.', ops: [
        [2, 'Veinte al rojo.', 'Vinte no vermelho.', 'Veinte al rojo. Elegante.', 'Vinte no vermelho. Elegante.', 'Número + al + cor. Curto, seco, cinematográfico.'],
        [1, 'Pongo veinte aquí.', 'Ponho vinte aqui.', '¿En el rojo? Perfecto.', 'No vermelho? Perfeito.', 'Apontar também é um idioma.'],
        [0, 'Todo a la suegra.', 'Tudo na sogra.', 'Esa casilla siempre gana.', 'Essa casa sempre ganha.', 'Suegra é sogra. A piada atravessa fronteiras.'] ] },
      { es: '¡Rojo, dieciocho! Usted gana.', pt: 'Vermelho, dezoito! Você ganhou.', meta: 'Comemore e peça para trocar as fichas.', ops: [
        [2, '¡Qué suerte! ¿Dónde cambio las fichas?', 'Que sorte! Onde troco as fichas?', 'En la caja, a la derecha. Vaya antes de arrepentirse.', 'No caixa, à direita. Vá antes de se arrepender.', 'Caja é caixa, no banco, no mercado e no cassino.'],
        [1, '¡Gané!', 'Ganhei!', 'La casa le felicita. La casa también sabe esperar.', 'A casa parabeniza você. A casa também sabe esperar.', 'Certo. Agora vá trocar as fichas.'],
        [0, '¡Otra vez, todo!', 'De novo, tudo!', 'La casa le agradece desde ya.', 'A casa já agradece.', 'Otra vez é de novo. Aqui, também é um péssimo conselho.'] ] },
      { es: '¿Otra copa, por cuenta de la casa?', pt: 'Outra taça, por conta da casa?', meta: 'Aceite, mas diga que parou de jogar.', ops: [
        [2, 'La copa sí. El juego, no más.', 'A taça, sim. O jogo, chega.', 'Usted es un peligro: sabe retirarse.', 'Você é um perigo: sabe a hora de parar.', 'Copa é taça. No más é chega.'],
        [1, 'Sí, gracias.', 'Sim, valeu.', 'Con mucho gusto. La mesa sigue abierta.', 'Com muito prazer. A mesa continua aberta.', 'Certo. É grátis por um motivo.'],
        [0, 'La copa del mundo, por favor.', 'A Copa do Mundo, por favor.', '¿Brasil? Esa también lleva tiempo sin salir.', 'Brasil? Essa também faz tempo que não sai.', 'Golpe baixo do Joaquín. Copa é a taça, a de beber e a de erguer.'] ] },
    ],
  },
];

// Frases para usar na hora, sem história.
export const FRASES = [
  ['Pedir com classe', [
    ['Quisiera una mesa para dos.', 'Eu gostaria de uma mesa para dois.'], ['¿Me trae otra, por favor?', 'Me traz outra, por favor?'], ['Sin hielo, por favor.', 'Sem gelo, por favor.'], ['No muy dulce, por favor.', 'Não muito doce, por favor.'],
    ['¿Esto pica?', 'Isto é apimentado?'], ['La carne, término medio.', 'A carne, ao ponto.'], ['¿Se puede pagar con tarjeta?', 'Dá para pagar com cartão?'], ['Todo estuvo delicioso.', 'Estava tudo delicioso.'] ]],
  ['Entender e ganhar tempo', [
    ['Más despacio, por favor.', 'Mais devagar, por favor.'], ['¿Me lo repite, por favor?', 'Pode repetir, por favor?'], ['No entiendo.', 'Não entendo.'], ['¿Cómo se dice esto?', 'Como se diz isto?'], ['¿Me lo escribe?', 'Pode escrever para mim?'], ['Hablo un poco de español.', 'Falo um pouco de espanhol.'] ]],
  ['Circular', [
    ['¿Dónde está el baño?', 'Onde fica o banheiro?'], ['¿Queda lejos?', 'Fica longe?'], ['¿Se puede ir a pie?', 'Dá para ir a pé?'], ['Déjeme aquí, por favor.', 'Me deixe aqui, por favor.'], ['¿A qué hora sale?', 'A que horas sai?'], ['¿Es seguro de noche?', 'É seguro à noite?'] ]],
  ['Comprar', [
    ['Solo estoy mirando, gracias.', 'Só estou olhando, valeu.'], ['¿Me hace un descuento?', 'Me faz um desconto?'], ['¿Lo tiene en otro color?', 'Tem em outra cor?'], ['Me lo llevo.', 'Vou levar.'], ['Está fuera de mi presupuesto.', 'Está fora do meu orçamento.'] ]],
  ['Pôr limites', [
    ['No me interesa, gracias.', 'Não me interessa, valeu.'], ['Ya dije que no.', 'Já disse que não.'], ['Déjeme en paz.', 'Me deixe em paz.'], ['Voy a llamar a seguridad.', 'Vou chamar a segurança.'] ]],
  ['Emergência', [
    ['Necesito ayuda.', 'Preciso de ajuda.'], ['Llame a una ambulancia.', 'Chame uma ambulância.'], ['Necesito un médico.', 'Preciso de um médico.'], ['Me robaron.', 'Me roubaram.'], ['Perdí mi pasaporte.', 'Perdi meu passaporte.'], ['¿Dónde está el hospital más cercano?', 'Onde fica o hospital mais próximo?'] ]],
];

// Gírias dominicanas: [gíria, sentido, exemplo, tradução].
export const GIRIAS = [
  ['¿Qué lo qué?', 'E aí? Cumprimento informal, entre conhecidos.', '¿Qué lo qué, mi hermano?', 'E aí, meu irmão?'],
  ['Una fría', 'Uma cerveja bem gelada.', 'Vamos a beber una fría.', 'Vamos tomar uma gelada.'],
  ['Un chin', 'Um pouquinho.', 'Espérame un chin.', 'Me espera um pouquinho.'],
  ['Vaina', 'Coisa, troço. Também aborrecimento. Informal.', '¿Qué vaina es esa?', 'Que troço é esse?'],
  ['Guagua', 'Ônibus.', 'La guagua sale a las ocho.', 'O ônibus sai às oito.'],
  ['Colmado', 'Mercadinho de bairro, que também é bar e ponto de encontro.', 'Nos vemos en el colmado.', 'A gente se vê no mercadinho.'],
  ['Jevi', 'Muito legal.', 'La fiesta estuvo jevi.', 'A festa foi muito legal.'],
  ['Ahorita', 'Mais tarde, sem compromisso com o relógio.', 'Ahorita te llamo.', 'Mais tarde te ligo.'],
  ['Motoconcho', 'Mototáxi.', 'El motoconcho es rápido, pero peligroso.', 'O mototáxi é rápido, mas perigoso.'],
  ['Tostones', 'Banana-da-terra verde, amassada e frita.', 'Un pescado con tostones, por favor.', 'Um peixe com tostones, por favor.'],
  ['Mangú', 'Purê de banana-da-terra, clássico do café da manhã.', 'Quiero probar el mangú.', 'Quero provar o mangú.'],
  ['A la orden', 'Às ordens. Resposta comum a "gracias".', 'Gracias. A la orden.', 'Valeu. Às ordens.'],
];
