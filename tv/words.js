// Every line spoken between the puzzles. Change anything here freely.
const words={
 // Work orders for the main tickets. The customers are made up.
 orders:{
  1:{name:'Walt Pruitt',place:'Speedway'},
  2:{name:'The Hendersons',place:'Beech Grove'},
  3:{name:'Dale Whitaker',place:'Fountain Square'},
  4:{name:'Ruth Kessler',place:'Broad Ripple'},
  5:{name:'Mrs. Delaney',place:'Irvington'}
 },
 opening:{
  title:'T.D. Yost and Son',
  subtitle:'Indianapolis, 1980'
 },
 // From the shop to the projection lab
 forward:{
  title:'Yost Technologies',
  subtitle:'2004',
  go:'Into the projection lab'
 },
 // From the projection lab back to the engineering lab. The story saves RCA for the ending.
 back:{
  title:'Yost Electronics',
  subtitle:'Indianapolis, 1985',
  go:'Go in'
 },
 ending:{
  // Set a figure to a picture file, like 'patent-4316214.png', to show the
  // original drawing in place of the typed card.
  patents:[
   {number:'4,316,214',title:'Keying signal generator with input control for false output immunity',filed:'August 29, 1980',granted:'February 16, 1982',figure:''},
   {number:'4,371,891',title:'Chrominance signal processor',filed:'April 10, 1981',granted:'February 1, 1983',figure:''},
   {number:'4,583,121',title:'Backporch gating pulse generator subject to disabling during vertical sync interval',filed:'December 14, 1983',granted:'April 15, 1986',figure:''}
  ],
  inventor:'Thomas D. Yost',
  // Scott's words for Dad. While this is empty the game skips the screen.
  dedication:'Thanks for showing me how to be an engineer',
  signed:'Scott',
  // Dad receiving the IEEE award, center.
  award:'yost-ieee-1985.jpg',
  // The last picture before the set is switched off.
  photo:'pony.jpg',
  title:'For Dad',
  subtitle:'Thomas Yost, RCA Indianapolis',
  go:'Back to the bench'
 }
}
