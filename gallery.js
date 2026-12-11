const filterButtons= document.querySelectorAll(".filter-btn");
const cards = document.querySelectorAll(".site-card");
const emptyMsg =document.getElementById("galleryEmpty");
function showRegion(region){
  let shown = 0;
  cards.forEach(card =>{
    const match = region === "all" || card.dataset.region ===region;
    card.classList.toggle ("hidden ",!match);
    if (match) shown++;
  });
  emptyMsg.classList.toggle("hidden",shown > 0);
}
filterButtons.forEach(btn=>{
btn.addEventListener("click", ()=>{
  filterButtons.forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  showRegion(btn.dataset.region);
});

});