const exercise = (id, name, type, equipment, muscles, cue, level='Base', timed=false) =>
  ({id,name,type,equipment,muscles:muscles.split(', '),cue,level,timed});
export const catalog = [
 exercise('wall','Flexão na parede','Calistenia','Parede','Peitoral, Tríceps, Ombros','Mantenha o tronco alinhado enquanto dobra e estende os cotovelos.'),
 exercise('pushup','Flexão de braços','Calistenia','Sem equipamento','Peitoral, Tríceps, Ombros','Mantenha cabeça, tronco e quadril alinhados. Baixe o peito com controle.','Intermediário'),
 exercise('squat','Agachamento curto','Calistenia','Sem equipamento','Quadríceps, Glúteos','Leve o quadril para trás e acompanhe a direção dos pés com os joelhos.'),
 exercise('reverseLunge','Afundo para trás','Calistenia','Sem equipamento','Quadríceps, Glúteos','Dê um passo para trás e flexione os joelhos com controle. Alterne as pernas.','Intermediário'),
 exercise('bridge','Ponte de quadril','Calistenia','Colchonete','Glúteos, Posteriores da coxa','Com os pés no chão, eleve o quadril sem arquear a lombar.'),
 exercise('birddog','Braço e perna opostos','Calistenia','Colchonete','Tronco, Glúteos','Em quatro apoios, estenda um braço e a perna oposta sem girar a pelve.'),
 exercise('sidePlank','Elevação de quadril na prancha lateral','Calistenia','Colchonete','Oblíquos, Tronco, Ombros','Apoie o antebraço com o cotovelo sob o ombro. Eleve o quadril com controle e repita do outro lado.','Intermediário'),
 exercise('sideLunge','Afundo lateral','Calistenia','Sem equipamento','Quadríceps, Glúteos, Adutores','Afaste um pé e leve o quadril para o lado com controle. Alterne os lados.','Intermediário'),
 exercise('hipHinge','Inclinação do quadril','Calistenia','Sem equipamento','Glúteos, Posteriores da coxa','Leve o quadril para trás com joelhos flexíveis e coluna neutra.'),
 exercise('curl','Rosca direta','Academia','Halteres','Bíceps, Antebraços','Mantenha os cotovelos perto do tronco e as palmas voltadas para cima durante a subida.'),
 exercise('hammerCurl','Rosca martelo','Academia','Halteres','Bíceps, Braquial, Antebraços','Com as palmas voltadas uma para a outra, dobre os cotovelos sem balançar o tronco.'),
 exercise('row','Remada com halteres','Academia','Halteres','Costas, Bíceps, Ombros','Incline o tronco a partir do quadril. Puxe os cotovelos para trás sem balançar o corpo.','Intermediário'),
 exercise('fly','Crucifixo com halteres','Academia','Halteres e banco','Peitoral, Ombros','Abra os braços em arco, com os cotovelos levemente dobrados.','Intermediário'),
 exercise('flatPress','Supino reto','Academia','Halteres e banco','Peitoral, Tríceps, Ombros','Apoie os pés. Abaixe os halteres ao lado do peito e retorne com controle.'),
 exercise('inclinePress','Supino inclinado','Academia','Halteres e banco inclinado','Peitoral, Ombros, Tríceps','Apoie as costas no banco e mantenha os punhos alinhados com os cotovelos.','Intermediário'),
 exercise('jacks','Polichinelo','Condicionamento','Sem equipamento','Pernas, Ombros','Abra braços e pernas com um salto curto e aterrisse com controle.','Base',true),
 exercise('highknees','Joelhos altos alternados','Condicionamento','Sem equipamento','Pernas, Tronco','Eleve um joelho de cada vez e ajuste o ritmo ao espaço disponível.','Base',true),
 exercise('inclinePush','Flexão inclinada','Calistenia','Banco firme','Peitoral, Tríceps, Ombros','Apoie as mãos em um banco firme. Mantenha o corpo alinhado e leve o peito em direção ao apoio.'),
 exercise('assistedPull','Barra fixa assistida','Academia','Máquina assistida','Costas, Bíceps','Apoie os joelhos na plataforma e puxe os cotovelos para baixo. Desça com controle.'),
 exercise('assistedDip','Paralelas assistidas','Academia','Máquina assistida','Tríceps, Peitoral, Ombros','Apoie os joelhos na plataforma, mantenha as mãos fixas e dobre os cotovelos em amplitude confortável.'),
 exercise('deadBug','Dead bug','Calistenia','Colchonete','Abdômen, Tronco','Deite de costas e estenda braço e perna opostos sem deixar a lombar arquear. Alterne os lados.'),
 exercise('legPress','Leg press 45°','Academia','Leg press','Quadríceps, Glúteos','Mantenha os pés apoiados na plataforma e as costas no encosto. Estenda as pernas sem travar os joelhos.'),
 exercise('sledPull','Puxada de trenó para trás','Condicionamento','Trenó e pista','Quadríceps, Glúteos, Tronco','De frente para o trenó, segure a alça e caminhe para trás com passos controlados em pista livre.','Intermediário',true),
 exercise('sled','Empurrar trenó','Condicionamento','Trenó e pista','Quadríceps, Glúteos, Panturrilhas, Tronco','Empurre pelas alças com passos curtos. Use uma pista livre e uma carga que permita controlar o movimento.','Intermediário',true),
];
export const byId = Object.fromEntries(catalog.map(e=>[e.id,e]));
export const presets = [
 {name:'Calistenia em casa', label:'Força', description:'Base de movimento com peso corporal.', ids:['wall','squat','bridge','birddog','sidePlank']},
 {name:'Força com halteres', label:'Massa muscular', description:'Treino de membros superiores com halteres e banco.', ids:['flatPress','row','curl','hammerCurl','fly']},
 {name:'Circuito de condicionamento', label:'Condicionamento', description:'Alternância de exercícios com o peso corporal.', ids:['jacks','highknees','squat','reverseLunge']},
 {name:'Calistenia iniciante', label:'Base', description:'Movimentos básicos com apoio e controle do tronco.', ids:['inclinePush','squat','bridge','deadBug']},
 {name:'Costas e puxada', label:'Costas', description:'Puxada vertical assistida e remada com halteres.', ids:['assistedPull','row','curl','hammerCurl']},
 {name:'Pernas e tronco', label:'Pernas', description:'Leg press, quadril e estabilidade do tronco.', ids:['legPress','reverseLunge','deadBug','sidePlank']},
 {name:'Circuito com trenó', label:'Trenó', description:'Alterne empurrar e puxar em uma pista livre.', ids:['sled','sledPull']},
 {name:'Trenó na academia', label:'Trenó', description:'Blocos curtos de esforço e recuperação. Ajuste a carga e a duração.', ids:['sled']},
];
export const defaultItem = id => byId[id].timed
 ? {id,sets:id==='sled'?10:3,amount:30,rest:id==='sled'?75:45,mode:'time'}
 : {id,sets:3,amount:10,rest:60,mode:'reps'};
