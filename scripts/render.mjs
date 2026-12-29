import {readFileSync} from 'node:fs'
import {createSvg,createProductiveCard,createDonutChartCard} from '../vendor/renderers.mjs'
const {days,hours,languages,stats,byLanguage}=JSON.parse(readFileSync(0,'utf8'))
const contributionCalendar=days.map(([date,contributionCount,contributionLevel])=>({date:new Date(date),contributionCount,contributionLevel}))
const files={}
for(const mode of ['dark','light']){
  const dark=mode==='dark'
  const settings=JSON.parse(readFileSync('vendor/GitBlockSettings.json'))
  const background=dark?'#101d35':'#f2f7ff', text=dark?'#e3efff':'#193459', title=dark?'#80caff':'#1658ba'
  const palette=[dark?'#284068':'#dae9fc','#88cfff','#529cff','#3176ea',dark?'#53eaff':'#1655d9']
  settings.contribPatterns.forEach(({top},i)=>{
    top.backgroundColor=palette[i]
    top.foregroundColor=i?'#07326d':dark?'#435e83':'#abc8e9'
  })
  settings.backgroundColor=background
  Object.assign(settings,{foregroundColor:text,strongColor:title,weakColor:text,radarColor:title})
  const colors=['#448bfa','#39c1e3','#8c9afb','#6497bf','#b3dffa']
  const contributesLanguage=byLanguage.map(([language,contributions],i)=>({language,contributions,color:colors[i%5]}))
  files['assets/city-'+mode+'.svg']=createSvg({...stats,contributionCalendar,contributesLanguage},settings,false)
  const theme={background,text,title,stroke:background,strokeOpacity:0,chart:title,icon:title}
  const data=languages.map(([name,value],i)=>({name,value,color:['#448bfa','#39c1e3','#8c9afb','#6497bf','#b3dffa'][i]}))
  files['assets/languages-'+mode+'.svg']=createDonutChartCard('Languages · bytes',data,theme)
  files['assets/hours-'+mode+'.svg']=createProductiveCard(hours,theme,9,'JST')
}
console.log(JSON.stringify(files))
