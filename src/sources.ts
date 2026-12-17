export const textbook='TH122-43_《机械设计基础》（第2版）_陶平 编_ISBN：978-7-5680-6999-1.pdf'
export const assignments:Record<string,{file:string;slide:string;work:string;note?:string}>={
 linkage:{file:'第3章平面连杆机构(lijia).ppt',slide:'57 / 57',work:'3-3、3-5、3-8'},
 cam:{file:'第4章凸轮机构(lijia).ppt',slide:'82 / 82',work:'4-6、4-9',note:'原页写作“4-6,9”。部分课件导数符号需结合单位核对。'},
 gear:{file:'第5章齿轮机构(lijia1).ppt',slide:'385 / 385',work:'5-4、5-8、5-10',note:'第21—42页夹入第2章速度瞬心内容。'},
 train:{file:'第6章轮系-简1.ppt',slide:'38 / 38',work:'6-7、6-9、6-10、6-11'},
 fatigue:{file:'第8章 机械零件设计概论1(lijia).ppt',slide:'29 / 29',work:'自学 8.4、8.5；末页未列习题题号'},
 bolt:{file:'第9章 连接-2(lijia)英才班.ppt',slide:'120 / 120',work:'9-1、9-8',note:'另一个带“(1)”的第9章文件与本课件内容完全相同。'},
 key:{file:'第9章 连接-2(lijia)英才班.ppt',slide:'107 / 120',work:'章末布置 9-1、9-8',note:'107页平键例题中工作长50mm，独立计算挤压应力59.0476MPa，与原稿59.1MPa舍入相符。'},
 'gear-strength':{file:'第10章 齿轮传动-2(lijia).ppt',slide:'92 / 93',work:'10-8、10-19',note:'末页只有“The End”，题号在倒数第二页。部分追加例题沿用旧章号；斜齿例题齿宽与当量齿数有原稿矛盾，平台采用明确给定系数的自编题。'},
 worm:{file:'第11章蜗杆传动（李佳少学时1）.ppt',slide:'26 / 26',work:'末页为散热措施，未列题号',note:'目录与正文节号不同，部分尺寸表有复制/量纲疑点，平台几何关系独立计算。'},
 bearing:{file:'第13章滚动轴承1(lijia).ppt',slide:'83 / 83',work:'末页为装拆内容，未列题号',note:'文件名“滚动轴承”，首页为“轴承”。57页寿命500h、61页代入5000h存在冲突；基本额定寿命对应90%可靠度。派生轴向力系数依具体类型，不通用。'},
 shaft:{file:'第14章轴(校版).ppt',slide:'44 / 44',work:'末页为轴径例题，未列题号',note:'α按静转矩0.3、脉动0.6、对称循环1。44页d=64.4的单位应为mm；课件例题键槽增径4%，本平台自编例题明确取5%，两者不混用。'}
}
export const materialURL=(file:string)=>`/materials/${encodeURIComponent(file)}`
