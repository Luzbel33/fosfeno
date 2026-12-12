// Thumbnails are stills from the bundled sketches. Browsing never runs a sketch.
class VisualShelf {
  constructor({icon, stored, store, refresh, choose}) {
    this.icon=icon
    this.store=store
    this.refresh=refresh
    this.choose=choose
    const saved=stored('favorites',[])
    this.favorites=new Set(Array.isArray(saved) ? saved : [])
    this.onlyFavorites=false
    this.filter=document.getElementById('onlyFavorites')
    this.filter.onclick=()=>{
      this.onlyFavorites=!this.onlyFavorites
      this.filter.setAttribute('aria-pressed',this.onlyFavorites)
      refresh()
    }
    this.list=document.getElementById('quickList')
    this.scores=['corona','nacar','orbital','abismo','seda','placas','cintas','cristal']
      .map(id=>SKETCHES.find(item=>item.id===id))
    const short=matchMedia('(min-width:1180px) and (max-height:695px)')
    const fit=()=>{
      const first=(this.page || 0)*(this.pageSize || 4)
      this.pageSize=short.matches ? 2 : 4
      this.pages=Math.ceil(this.scores.length/this.pageSize)
      this.show(Math.floor(first/this.pageSize))
    }
    short.addEventListener('change',fit)
    document.getElementById('quickPrev').onclick=()=>this.show(this.page-1)
    document.getElementById('quickNext').onclick=()=>this.show(this.page+1)
    fit()
  }
  preview(item) {
    const image=document.createElement('img')
    image.alt=''
    image.loading='lazy'
    image.decoding='async'
    image.src='assets/visuals/'+item.id+'.webp'
    return image
  }
  show(index) {
    this.page=(index+this.pages)%this.pages
    document.getElementById('quickPage').textContent=(this.page+1)+' / '+this.pages
    const items=this.scores.slice(this.page*this.pageSize,(this.page+1)*this.pageSize)
    this.list.replaceChildren(...items.map(item=>{
      const button=document.createElement('button')
      const name=document.createElement('span')
      name.textContent=item.name
      button.append(this.preview(item),name)
      button.onclick=()=>{ if (item.code!==this.code) this.choose(item) }
      return button
    }))
    this.mark(this.code,this.live,true)
  }
  mark(code, live, force=false) {
    if (!force && code===this.code && live===this.live) return
    this.code=code
    this.live=live
    Array.from(this.list.children).forEach((button,i)=>{
      const item=this.scores[this.page*this.pageSize+i]
      button.setAttribute('aria-pressed',item.code===code)
      button.title=(live ? 'Usar de fondo' : 'Preparar fondo')+' · '+item.name
    })
  }
  includes(item) {
    return !this.onlyFavorites || this.favorites.has(libraryItemId(item))
  }
  decorate(row, title, item) {
    if (!item.personal && !SKETCHES.includes(item)) return
    if (!item.personal && !item.source && !['eco','reaccion'].includes(item.id)) {
      title.prepend(this.preview(item))
    } else {
      title.insertAdjacentHTML('afterbegin',this.icon(item.source ? 'camera' : 'code'))
    }
    const key=libraryItemId(item)
    const star=document.createElement('button')
    star.className='favorite'
    star.innerHTML=this.icon('star')
    star.setAttribute('aria-label','Favorito · '+item.name)
    const sync=()=>{
      const active=this.favorites.has(key)
      star.title=active ? 'Quitar de favoritos' : 'Agregar a favoritos'
      star.setAttribute('aria-pressed',active)
    }
    sync()
    star.onclick=()=>{
      const next=new Set(this.favorites)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      if (!this.store('favorites',[...next])) return
      this.favorites=next
      if (this.onlyFavorites) {
        this.refresh()
        this.filter.focus({preventScroll:true})
      } else sync()
    }
    row.prepend(star)
  }
}
