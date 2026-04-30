#!/usr/bin/env node

const { CronExpressionParser } = require('cron-parser');
const readline = require('readline');

// 解析 Cron 表达式并返回未来 n 次执行时间
function parseCronExpression(expression, count = 10) {
  try {
    const interval = CronExpressionParser.parse(expression);
    const nextRuns = [];
    
    for (let i = 0; i < count; i++) {
      try {
        const next = interval.next();
        nextRuns.push(next.toDate());
      } catch (e) {
        break;
      }
    }
    
    return {
      success: true,
      expression: expression,
      nextRuns: nextRuns,
      count: nextRuns.length
    };
  } catch (error) {
    return {
      success: false,
      expression: expression,
      error: error.message
    };
  }
}

// 格式化日期时间
function formatDateTime(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const weekday = weekdays[date.getDay()];
  
  return {
    full: `${year}-${month}-${day} ${hours}:${minutes}:${seconds} ${weekday}`,
    year,
    month,
    day,
    hours,
    minutes,
    seconds,
    weekday,
    weekdayIndex: date.getDay()
  };
}

// 生成 ASCII 日历展示
function generateCalendarView(dates) {
  if (dates.length === 0) {
    return '';
  }
  
  // 按月份分组
  const months = {};
  dates.forEach(date => {
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (!months[key]) {
      months[key] = [];
    }
    months[key].push(date);
  });
  
  let calendarOutput = '\n📅 日历视图预览\n';
  calendarOutput += '=' .repeat(50) + '\n\n';
  
  // 为每个月生成日历
  Object.keys(months).sort().forEach(monthKey => {
    const [year, month] = monthKey.split('-').map(Number);
    const monthDates = months[monthKey];
    
    // 获取该月的执行日期集合
    const runDays = new Set(monthDates.map(d => d.getDate()));
    
    // 月份标题
    const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', 
                       '七月', '八月', '九月', '十月', '十一月', '十二月'];
    calendarOutput += `📆 ${year}年 ${monthNames[month - 1]}\n`;
    calendarOutput += '─'.repeat(35) + '\n';
    calendarOutput += ' 日  一  二  三  四  五  六\n';
    
    // 获取该月第一天是星期几
    const firstDay = new Date(year, month - 1, 1);
    const firstDayWeekday = firstDay.getDay();
    
    // 获取该月的天数
    const daysInMonth = new Date(year, month, 0).getDate();
    
    // 生成日历行
    let weekRow = '';
    
    // 填充前导空格
    for (let i = 0; i < firstDayWeekday; i++) {
      weekRow += '    ';
    }
    
    // 填充日期
    for (let day = 1; day <= daysInMonth; day++) {
      const isRunDay = runDays.has(day);
      const dayStr = String(day).padStart(2, '0');
      
      if (isRunDay) {
        // 高亮显示执行日期
        weekRow += `[${dayStr}]`;
      } else {
        weekRow += ` ${dayStr} `;
      }
      
      // 检查是否是星期六（换行）
      const currentWeekday = (firstDayWeekday + day - 1) % 7;
      if (currentWeekday === 6) {
        calendarOutput += weekRow + '\n';
        weekRow = '';
      }
    }
    
    // 输出最后一行（如果有剩余）
    if (weekRow.length > 0) {
      calendarOutput += weekRow + '\n';
    }
    
    // 显示该月的具体执行时间
    calendarOutput += '\n⏰ 执行时间点:\n';
    monthDates.sort((a, b) => a - b).forEach(date => {
      const formatted = formatDateTime(date);
      calendarOutput += `   • ${formatted.full}\n`;
    });
    
    calendarOutput += '\n';
  });
  
  return calendarOutput;
}

// 验证日期是否符合特定条件（用于测试）
function validateDates(dates, options) {
  const { allowedWeekdays, startHour, endHour } = options;
  const results = [];
  
  dates.forEach((date, index) => {
    const weekday = date.getDay();
    const hour = date.getHours();
    
    let valid = true;
    let reasons = [];
    
    // 检查星期几
    if (allowedWeekdays && !allowedWeekdays.includes(weekday)) {
      valid = false;
      const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      reasons.push(`星期错误: ${weekdays[weekday]} (期望: ${allowedWeekdays.map(w => weekdays[w]).join(', ')})`);
    }
    
    // 检查小时范围
    if (startHour !== undefined && endHour !== undefined) {
      if (hour < startHour || hour > endHour) {
        valid = false;
        reasons.push(`小时错误: ${hour}:00 (期望: ${startHour}:00-${endHour}:00)`);
      }
    }
    
    results.push({
      index: index + 1,
      date: formatDateTime(date).full,
      valid,
      reasons: reasons.length > 0 ? reasons : ['通过验证']
    });
  });
  
  return results;
}

// 主函数
function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  console.log('⏰ Cron 表达式实时验证工具');
  console.log('=' .repeat(50));
  console.log('说明: 输入 Cron 表达式，自动计算未来 10 次执行时间');
  console.log('Cron 格式: 秒 分 时 日 月 星期 (可选)');
  console.log('示例: */15 0-5 * * 1-5 (每15分钟，0-5点，周一至周五)');
  console.log('=' .repeat(50) + '\n');
  
  rl.question('请输入 Cron 表达式: ', (expression) => {
    console.log('\n' + '─'.repeat(50));
    console.log(`解析表达式: ${expression}`);
    console.log('─'.repeat(50) + '\n');
    
    const result = parseCronExpression(expression.trim(), 10);
    
    if (!result.success) {
      console.log('❌ 表达式解析错误:');
      console.log(`   ${result.error}`);
      console.log('\n💡 常见错误:');
      console.log('   - 字段数量不正确 (应为 5 或 6 个字段)');
      console.log('   - 范围值超出允许范围');
      console.log('   - 语法错误 (如缺少空格或使用了错误的特殊字符)');
      rl.close();
      return;
    }
    
    if (result.nextRuns.length === 0) {
      console.log('⚠️  未找到未来的执行时间');
      rl.close();
      return;
    }
    
    // 输出表格形式的执行时间
    console.log('📋 未来 10 次执行时间:');
    console.log('─'.repeat(50));
    console.log('  # | 执行时间');
    console.log('─'.repeat(50));
    
    result.nextRuns.forEach((date, index) => {
      const formatted = formatDateTime(date);
      console.log(` ${String(index + 1).padStart(2, '0')} | ${formatted.full}`);
    });
    
    // 输出日历视图
    console.log(generateCalendarView(result.nextRuns));
    
    // 显示表达式解析说明
    console.log('📝 表达式解析:');
    console.log('─'.repeat(50));
    
    const parts = expression.trim().split(/\s+/);
    const fieldNames = parts.length === 6 
      ? ['秒', '分', '时', '日', '月', '星期']
      : ['分', '时', '日', '月', '星期'];
    
    parts.forEach((part, index) => {
      console.log(`   ${fieldNames[index]}: ${part}`);
    });
    
    console.log('\n✅ 解析完成！以上是该 Cron 表达式的执行计划预览。');
    
    rl.close();
  });
}

// 导出函数供测试使用
module.exports = {
  parseCronExpression,
  formatDateTime,
  validateDates,
  generateCalendarView
};

// 如果直接运行此文件，则执行主函数
if (require.main === module) {
  main();
}
