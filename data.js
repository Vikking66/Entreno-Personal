// Rutina: 5 días de musculación (lunes a viernes) y 2 de cardio fuerte (sábado y domingo).
// [id, nombre, material, series, mínimo, máximo]; una pareja = se alternan una semana sí y otra no
const W=[['m10',10],['m22',22.5]];
const PLANS={
 PT:{n:'Pecho y tríceps',s:'Pecho',ex:[
  ['banca','Press de banca','barraU',4,6,8],
  [['inclinado','Press inclinado con mancuernas','m22',3,8,12],['planomanc','Press plano con mancuernas','m22',3,8,12]],
  ['flexiones','Flexiones','pc',3,10,20],
  ['frances','Press francés con barra Z','z',3,10,12],
  ['fondos','Fondos en banco','pc',3,10,15]]},
 EB:{n:'Espalda y bíceps',s:'Espalda',ex:[
  ['muerto','Peso muerto','barraL',3,5,6],
  [['remobarra','Remo con barra','barraU',4,8,10],['pendlay','Remo Pendlay','barraU',4,6,8]],
  ['remo1','Remo a una mano','m22',3,10,12],
  ['pullover','Pullover con mancuerna','m22',3,10,12],
  [['curlz','Curl con barra Z','z',3,10,12],['martillo','Curl martillo','m10',3,10,12]]]},
 HA:{n:'Hombro y abdomen',s:'Hombro',ex:[
  ['militar','Press militar de pie','barraU',4,6,8],
  [['arnold','Press Arnold','m10',3,10,12],['menton','Remo al mentón con barra Z','z',3,10,12]],
  ['laterales','Elevaciones laterales','m10',3,8,12],
  ['pajaros','Pájaros inclinado','m10',3,12,15],
  [['plancha','Plancha frontal','seg',3,30,45],['planchalat','Plancha lateral (por lado)','seg',3,20,40]],
  [['deadbug','Dead bug (por lado)','pc',3,8,12],['elevpiernas','Elevación de piernas tumbado','pc',3,10,15]]]},
 PI:{n:'Pierna',s:'Pierna',ex:[
  ['sentadilla','Sentadilla trasera','barraL',4,6,8],
  [['rdl','Peso muerto rumano','barraL',3,8,10],['buenosdias','Buenos días con barra','barraL',3,8,10]],
  [['bulgara','Sentadilla búlgara (por pierna)','m10',3,8,10],['zancadas','Zancadas (por pierna)','m10',3,10,12]],
  [['hipthrust','Hip thrust','barraL',3,10,12],['puente1','Puente de glúteo a una pierna','pc',3,12,15]],
  ['gemelos','Elevación de gemelos','barraL',3,12,15]]},
 TC:{n:'Torso completo',s:'Torso',ex:[
  [['planomanc','Press plano con mancuernas','m22',3,8,12],['inclinado','Press inclinado con mancuernas','m22',3,8,12]],
  ['remosupino','Remo con barra agarre supino','barraU',4,8,10],
  [['laterales','Elevaciones laterales','m10',3,8,12],['arnold','Press Arnold','m10',3,10,12]],
  [['martillo','Curl martillo','m10',3,10,12],['curlz','Curl con barra Z','z',3,10,12]],
  [['fondos','Fondos en banco','pc',3,10,15],['frances','Press francés con barra Z','z',3,10,12]]]},
 CI:{n:'Cardio: intervalos',s:'Cardio',cardio:1,note:'Haz una serie de cada ejercicio, una detrás de otra, y repite la vuelta. Descansa 30 segundos entre ejercicios. Si vienes muy cargado de la semana, baja el ritmo.',ex:[
  ['swing','Swing con mancuerna','m22',4,15,20],
  ['escaladores','Escaladores','seg',4,30,45],
  ['saltos','Saltos de tijera','seg',4,40,60],
  ['rodillas','Rodillas arriba','seg',4,30,45]]},
 CF:{n:'Cardio: seguido',s:'Cardio',cardio:1,note:'Cardio fuerte sin parar. Si vienes muy cargado de la semana, hoy hazlo suave.',ex:[
  ['circuito','Correr, bici o cuestas','min',1,30,45],
  ['saltos','Saltos de tijera','seg',3,40,60],
  ['escaladores','Escaladores','seg',3,30,45]]}
};
const DAYMAP={1:'PT',2:'EB',3:'HA',4:'PI',5:'TC',6:'CI',0:'CF'};
// Cambios de un día suelto: fecha y sesión que toca en lugar de la habitual
const CAMBIOS={'2026-12-24':'EB'};
const FIN=['10 min sin parar: 10 sentadillas goblet con 22,5 kg, 10 flexiones, 20 escaladores.',
 'Cada minuto, 10 min: 8 flexiones y 8 remos con 22,5 kg; descansa lo que sobre.',
 '5 rondas de 40 s de trabajo y 20 s de descanso: saltos de tijera y escaladores.',
 '10 min sin parar: 10 press de hombro con 10 kg, 10 flexiones, 15 abdominales bicicleta por lado.',
 'Escalera 1-10: 1 burpee + 1 sentadilla goblet, luego 2+2… hasta 10+10, o 12 minutos.',
 '8 rondas de 20 s a tope y 10 s de descanso: swing con la de 22,5 kg.'];
const HOW={
 "sentadilla": ["Barra sobre los trapecios, pies a la anchura de hombros, puntas algo abiertas.","Baja sacando la cadera atrás y las rodillas en la línea de los pies, hasta que el muslo quede paralelo o algo más.","Sube empujando el suelo con todo el pie, pecho alto y espalda neutra."],
 "rdl": ["De pie con la barra, rodillas un poco flexionadas y fijas.","Lleva la cadera atrás deslizando la barra pegada a los muslos hasta notar estirar los isquios.","Sube apretando glúteo; la espalda nunca se redondea."],
 "buenosdias": ["Barra en la espalda como en la sentadilla, rodillas algo flexionadas.","Inclina el tronco llevando la cadera atrás hasta casi paralelo al suelo.","Vuelve arriba apretando glúteos, espalda recta todo el rato."],
 "bulgara": ["Pie de atrás apoyado en el banco, el de delante un paso largo adelantado.","Baja recto hasta que la rodilla de atrás casi toque el suelo.","Empuja con el talón de delante; el tronco algo inclinado adelante."],
 "hipthrust": ["Espalda alta apoyada en el banco, barra sobre la cadera (con una toalla).","Pies firmes, rodillas a 90° arriba.","Sube la cadera hasta alinear tronco y muslos, aprieta glúteo un segundo y baja."],
 "puente1": ["Tumbado, una pierna flexionada y la otra estirada al aire.","Sube la cadera empujando con el talón apoyado.","Aguanta un segundo arriba sin arquear la zona lumbar."],
 "plancha": ["Antebrazos bajo los hombros, cuerpo en línea de cabeza a talones.","Aprieta abdomen y glúteos, sin hundir ni subir la cadera.","Respira normal durante todo el tiempo."],
 "planchalat": ["De lado, antebrazo bajo el hombro, pies uno sobre otro.","Sube la cadera hasta formar una línea recta.","Aguanta sin dejar caer la cadera; luego cambia de lado."],
 "banca": ["Ojos bajo la barra, omóplatos juntos y hacia abajo, pies firmes en el suelo.","Baja la barra a la parte baja del pecho con los codos a unos 45°.","Empuja hacia arriba y algo hacia atrás. Sin barras de seguridad: deja siempre 2 repeticiones de margen."],
 "remobarra": ["Inclinado unos 45° con la espalda recta y las rodillas flexionadas.","Tira de la barra hacia el ombligo llevando los codos atrás.","Baja controlando sin mover el tronco."],
 "pendlay": ["Tronco casi paralelo al suelo, barra apoyada en el suelo.","Tira explosivo hasta tocar la parte baja del pecho.","Devuelve la barra al suelo en cada repetición."],
 "militar": ["De pie, barra a la altura de las clavículas, glúteos y abdomen apretados.","Empuja recto hacia arriba apartando la cara y mete la cabeza bajo la barra al final.","No arquees la espalda baja."],
 "arnold": ["Sentado, mancuernas delante de la cara con las palmas hacia ti.","Sube girando las palmas hacia delante mientras empujas.","Baja deshaciendo el giro."],
 "remo1": ["Mano y rodilla del mismo lado en el banco, espalda plana.","Tira de la mancuerna hacia la cadera, no hacia el hombro.","Baja estirando del todo sin girar el tronco."],
 "curlz": ["De pie, codos pegados al cuerpo.","Sube la barra sin balancear el tronco.","Baja despacio, en unos 2-3 segundos."],
 "martillo": ["Mancuernas con las palmas mirándose.","Sube sin mover los codos.","Baja controlando."],
 "frances": ["Tumbado en el banco, barra Z con los brazos estirados sobre el pecho.","Dobla solo los codos bajando la barra hacia la frente.","Extiende sin abrir los codos."],
 "fondos": ["Manos en el borde del banco, piernas estiradas o flexionadas (más fácil).","Baja doblando los codos hacia atrás hasta unos 90°.","Sube sin encoger los hombros."],
 "muerto": ["Barra sobre la mitad del pie, agarre justo fuera de las piernas.","Espalda recta, pecho alto; empuja el suelo con las piernas hasta subir.","Bloquea arriba con glúteos y baja la barra pegada al cuerpo."],
 "zancadas": ["Paso largo hacia delante con una mancuerna en cada mano.","Baja hasta que la rodilla de atrás casi toque el suelo.","Vuelve empujando con el talón de delante, tronco recto."],
 "gemelos": ["Barra en la espalda, puntas sobre un disco o escalón.","Sube de puntillas todo lo posible y aguanta un segundo.","Baja el talón despacio hasta notar estirar."],
 "deadbug": ["Tumbado boca arriba, brazos al techo y rodillas a 90°.","Estira brazo y pierna contrarios sin despegar la zona lumbar del suelo.","Vuelve y cambia de lado."],
 "elevpiernas": ["Tumbado, manos junto a los glúteos.","Sube las piernas estiradas hasta la vertical.","Baja despacio sin que la espalda se arquee."],
 "inclinado": ["Banco a unos 30°, mancuernas a la altura del pecho.","Empuja hacia arriba juntándolas un poco al final.","Baja controlando hasta notar estirar el pecho."],
 "planomanc": ["Banco plano, omóplatos juntos.","Empuja las mancuernas hacia arriba.","Baja hasta la altura del pecho con los codos a 45°."],
 "remosupino": ["Igual que el remo con barra, pero con las palmas hacia arriba.","Tira hacia el ombligo con los codos pegados.","Baja controlando."],
 "pullover": ["Espalda alta cruzada sobre el banco, mancuerna con las dos manos sobre el pecho.","Bájala por detrás de la cabeza con los codos un poco flexionados.","Vuelve arriba tirando con la espalda y el pecho."],
 "menton": ["Barra Z con agarre abierto.","Sube los codos hacia los lados hasta la altura del pecho, no más arriba.","Baja despacio."],
 "laterales": ["Mancuernas a los lados, codos un poco flexionados.","Sube los brazos hacia los lados hasta la altura de los hombros.","Baja despacio; si no te sale limpio con 10 kg, haz menos repeticiones."],
 "pajaros": ["Inclinado hacia delante con la espalda recta.","Abre los brazos hacia los lados apretando la parte de atrás del hombro.","Baja sin impulso."],
 "flexiones": ["Manos algo más abiertas que los hombros, cuerpo recto de cabeza a talones.","Baja hasta que el pecho casi toque el suelo, con los codos a unos 45°.","Empuja sin hundir la cadera. Si no llegas, apoya las manos en el banco."],
 "swing": ["Mancuerna agarrada por un extremo con las dos manos, pies algo más abiertos que los hombros.","Lleva la cadera atrás con la espalda recta y la mancuerna entre las piernas.","Extiende la cadera de golpe: la fuerza sale del glúteo, los brazos solo acompañan."],
 "escaladores": ["Manos bajo los hombros y cuerpo recto, como en una flexión.","Lleva una rodilla al pecho y cambia de pierna rápido.","No subas la cadera ni rebotes con los hombros."],
 "saltos": ["De pie, pies juntos y brazos abajo.","Salta abriendo las piernas y subiendo los brazos por los lados.","Cae suave con la punta del pie y las rodillas sueltas."],
 "rodillas": ["Corre en el sitio subiendo las rodillas a la altura de la cadera.","Acompaña con los brazos y pisa con la punta del pie.","Tronco recto y ritmo alto todo el tiempo."],
 "circuito": ["Calienta 5 minutos suave.","Aprieta a un ritmo en el que solo puedas decir frases cortas.","Termina con 5 minutos suaves para bajar pulsaciones."]
};
// Ejercicio que se usa de dibujo cuando no hay uno propio
const FIGURA={circuito:'rodillas'};
