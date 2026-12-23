// Dress the ticket as a work order and stamp it when the repair passes.
{
 const line=document.createElement('p'),stamp=document.createElement('b')
 line.id='customer';stamp.id='stamp';stamp.textContent='Fixed'
 $('story').before(line);$('bench').append(stamp)
 function dress(){
  const order=words.orders[job]
  line.textContent=order?order.name+' · '+order.place:''
  line.hidden=!order
  stamp.hidden=!closed
 }
 window.addEventListener('ticket-opened',dress)
 window.addEventListener('ticket-closed',dress)
 dress()
}
