#!/usr/bin/env node

const { CronExpressionParser } = require('cron-parser');
const readline = require('readline');

// 解析 Cron 表达式并返回未来 n 次执行时间
function parseCronExpression(expression, count = 10, options = {}) {
  try {
    const interval = CronExpressionParser.parse(expression, options);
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
      error: translateErrorMessage(error.message)
    };
  }
}

// 将错误信息转换为中文友好提示
function translateErrorMessage(errorMsg) {
  // 字段数量错误
  if (errorMsg.includes('Invalid cron expression, expected 6 fields')) {
    return '字段数量不足，严格模式下需要 6 个字段（秒 分 时 日 月 星期）';
  }
  if (errorMsg.includes('too many fields')) {
    return '字段数量过多，最多支持 6 个字段';
  }
  
  // 范围错误
  const rangeMatch = errorMsg.match(/Constraint error, got range (\d+)-(\d+) expected range (\d+)-(\d+)/);
  if (rangeMatch) {
    const [, start, end, validStart, validEnd] = rangeMatch;
    return `范围错误：${start}-${end}，有效范围是 ${validStart}-${validEnd}`;
  }
  
  // 单个值错误
  const valueMatch = errorMsg.match(/Constraint error, got value (\d+) expected range (\d+)-(\d+)/);
  if (valueMatch) {
    const [, value, validStart, validEnd] = valueMatch;
    return `值错误：${value}，有效范围是 ${validStart}-${validEnd}`;
  }
  
  // 小时范围错误 (0-23)
  if (errorMsg.includes('hour') || errorMsg.includes('Hour')) {
    if (errorMsg.includes('expected range 0-23')) {
      return '小时范围错误，有效范围是 0-23';
    }
  }
  
  // 分钟范围错误 (0-59)
  if (errorMsg.includes('minute') || errorMsg.includes('Minute')) {
    if (errorMsg.includes('expected range 0-59')) {
      return '分钟范围错误，有效范围是 0-59';
    }
  }
  
  // 秒范围错误 (0-59)
  if (errorMsg.includes('second') || errorMsg.includes('Second')) {
    if (errorMsg.includes('expected range 0-59')) {
      return '秒范围错误，有效范围是 0-59';
    }
  }
  
  // 日期范围错误 (1-31)
  if (errorMsg.includes('day') || errorMsg.includes('Day')) {
    if (errorMsg.includes('expected range 1-31')) {
      return '日期范围错误，有效范围是 1-31';
    }
  }
  
  // 月份范围错误 (1-12)
  if (errorMsg.includes('month') || errorMsg.includes('Month')) {
    if (errorMsg.includes('expected range 1-12')) {
      return '月份范围错误，有效范围是 1-12';
    }
  }
  
  // 星期范围错误 (0-7)
  if (errorMsg.includes('week') || errorMsg.includes('Week') || errorMsg.includes('dayOfWeek')) {
    if (errorMsg.includes('expected range 0-7')) {
      return '星期范围错误，有效范围是 0-7（0和7都表示周日）';
    }
  }
  
  // 别名错误
  const aliasMatch = errorMsg.match(/Validation error, cannot resolve alias "([^"]+)"/);
  if (aliasMatch) {
    return `无法识别的别名："${aliasMatch[1]}"`;
  }
  
  // 严格模式下同时使用日和星期
  if (errorMsg.includes('Cannot use both dayOfMonth and dayOfWeek together')) {
    return '严格模式下不能同时指定日期和星期，请移除其中一个或使用非严格模式';
  }
  
  // 无效字符
  if (errorMsg.includes('Invalid characters')) {
    const charMatch = errorMsg.match(/got value: (.+)/);
    if (charMatch) {
      return `包含无效字符：${charMatch[1]}`;
    }
    return '表达式包含无效字符';
  }
  
  // 默认返回原始错误，但增加友好提示
  return `表达式格式错误：${errorMsg}`;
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

// 生成 ASCII 日历展示（改进版：同一天有多个时间点时用数字标记）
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
  calendarOutput += '=' .repeat(55) + '\n\n';
  
  // 为每个月生成日历
  Object.keys(months).sort().forEach(monthKey => {
    const [year, month] = monthKey.split('-').map(Number);
    const monthDates = months[monthKey];
    
    // 统计每天的执行次数
    const dayCounts = {};
    monthDates.forEach(date => {
      const day = date.getDate();
      dayCounts[day] = (dayCounts[day] || 0) + 1;
    });
    
    // 月份标题
    const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', 
                       '七月', '八月', '九月', '十月', '十一月', '十二月'];
    calendarOutput += `📆 ${year}年 ${monthNames[month - 1]}\n`;
    calendarOutput += '─'.repeat(40) + '\n';
    calendarOutput += ' 日   一   二   三   四   五   六\n';
    
    // 获取该月第一天是星期几
    const firstDay = new Date(year, month - 1, 1);
    const firstDayWeekday = firstDay.getDay();
    
    // 获取该月的天数
    const daysInMonth = new Date(year, month, 0).getDate();
    
    // 生成日历行
    let weekRow = '';
    
    // 填充前导空格
    for (let i = 0; i < firstDayWeekday; i++) {
      weekRow += '     ';
    }
    
    // 填充日期
    for (let day = 1; day <= daysInMonth; day++) {
      const count = dayCounts[day] || 0;
      const dayStr = String(day).padStart(2, '0');
      
      if (count > 0) {
        if (count === 1) {
          // 只有1个时间点：[01]
          weekRow += `[${dayStr}]`;
        } else {
          // 多个时间点：[01×3]
          weekRow += `[${dayStr}×${count}]`;
        }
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
    
    // 显示图例
    calendarOutput += '\n📌 图例说明:\n';
    calendarOutput += '   [01]   = 该天有 1 次执行\n';
    calendarOutput += '   [01×3] = 该天有 3 次执行\n';
    
    // 显示该月的具体执行时间（按日期分组）
    calendarOutput += '\n⏰ 执行时间点详情:\n';
    calendarOutput += '─'.repeat(40) + '\n';
    
    // 按日期分组显示
    const dayGroups = {};
    monthDates.sort((a, b) => a - b).forEach(date => {
      const dayKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      if (!dayGroups[dayKey]) {
        dayGroups[dayKey] = [];
      }
      dayGroups[dayKey].push(date);
    });
    
    Object.keys(dayGroups).sort().forEach(dayKey => {
      const dayDates = dayGroups[dayKey];
      const firstDate = dayDates[0];
      const formatted = formatDateTime(firstDate);
      const count = dayDates.length;
      
      if (count === 1) {
        calendarOutput += `\n   📅 ${dayKey} (${formatted.weekday}) - 1 次执行:\n`;
      } else {
        calendarOutput += `\n   📅 ${dayKey} (${formatted.weekday}) - ${count} 次执行:\n`;
      }
      
      dayDates.forEach((date, idx) => {
        const timeFormatted = formatDateTime(date);
        calendarOutput += `      ${idx + 1}. ${timeFormatted.hours}:${timeFormatted.minutes}:${timeFormatted.seconds}\n`;
      });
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

// 检查是否包含所有期望的星期几
function checkWeekdayCoverage(dates, expectedWeekdays) {
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const foundWeekdays = new Set();
  
  dates.forEach(date => {
    foundWeekdays.add(date.getDay());
  });
  
  const missingWeekdays = expectedWeekdays.filter(w => !foundWeekdays.has(w));
  const extraWeekdays = [...foundWeekdays].filter(w => !expectedWeekdays.includes(w));
  
  return {
    hasAllExpected: missingWeekdays.length === 0,
    hasOnlyExpected: extraWeekdays.length === 0,
    missing: missingWeekdays.map(w => weekdays[w]),
    extra: extraWeekdays.map(w => weekdays[w]),
    found: [...foundWeekdays].map(w => weekdays[w])
  };
}

// 主函数（循环输入模式）
function main() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  
  console.log('⏰ Cron 表达式实时验证工具');
  console.log('=' .repeat(55));
  console.log('说明: 输入 Cron 表达式，自动计算未来 10 次执行时间');
  console.log('      输入 "q" 或 "quit" 或 "exit" 退出程序');
  console.log('Cron 格式: 秒 分 时 日 月 星期 (可选)');
  console.log('示例: */15 0-5 * * 1-5 (每15分钟，0-5点，周一至周五)');
  console.log('=' .repeat(55) + '\n');
  
  function promptForExpression() {
    rl.question('请输入 Cron 表达式 (或 q 退出): ', (input) => {
      const expression = input.trim();
      
      // 检查退出命令
      if (expression === 'q' || expression === 'quit' || expression === 'exit') {
        console.log('\n👋 感谢使用，再见！');
        rl.close();
        return;
      }
      
      // 检查空输入
      if (expression === '') {
        console.log('⚠️  输入不能为空，请重新输入\n');
        promptForExpression();
        return;
      }
      
      console.log('\n' + '─'.repeat(55));
      console.log(`解析表达式: ${expression}`);
      console.log('─'.repeat(55) + '\n');
      
      const result = parseCronExpression(expression, 10);
      
      if (!result.success) {
        console.log('❌ 表达式解析错误:');
        console.log(`   ${result.error}`);
        console.log('\n💡 常见错误及解决方法:');
        console.log('   - 字段数量不正确: 应为 5 或 6 个字段，用空格分隔');
        console.log('   - 范围值超出允许范围:');
        console.log('     • 秒: 0-59');
        console.log('     • 分: 0-59');
        console.log('     • 时: 0-23');
        console.log('     • 日: 1-31');
        console.log('     • 月: 1-12');
        console.log('     • 星期: 0-7 (0和7都表示周日)');
        console.log('   - 语法错误: 检查是否使用了正确的特殊字符 (* , - /)');
        console.log('\n' + '─'.repeat(55) + '\n');
        promptForExpression();
        return;
      }
      
      if (result.nextRuns.length === 0) {
        console.log('⚠️  未找到未来的执行时间');
        console.log('💡 可能的原因:');
        console.log('   - 表达式只匹配过去的日期');
        console.log('   - 表达式存在逻辑冲突（如同时指定2月30日）');
        console.log('\n' + '─'.repeat(55) + '\n');
        promptForExpression();
        return;
      }
      
      // 输出表格形式的执行时间
      console.log('📋 未来 10 次执行时间:');
      console.log('─'.repeat(55));
      console.log('  # | 执行时间');
      console.log('─'.repeat(55));
      
      result.nextRuns.forEach((date, index) => {
        const formatted = formatDateTime(date);
        console.log(` ${String(index + 1).padStart(2, '0')} | ${formatted.full}`);
      });
      
      // 输出日历视图
      console.log(generateCalendarView(result.nextRuns));
      
      // 显示表达式解析说明
      console.log('📝 表达式解析:');
      console.log('─'.repeat(55));
      
      const parts = expression.split(/\s+/);
      const fieldNames = parts.length === 6 
        ? ['秒', '分', '时', '日', '月', '星期']
        : ['分', '时', '日', '月', '星期'];
      
      parts.forEach((part, index) => {
        console.log(`   ${fieldNames[index]}: ${part}`);
      });
      
      console.log('\n✅ 解析完成！以上是该 Cron 表达式的执行计划预览。');
      console.log('\n' + '─'.repeat(55) + '\n');
      
      // 继续提示输入
      promptForExpression();
    });
  }
  
  promptForExpression();
}

// 导出函数供测试使用
module.exports = {
  parseCronExpression,
  formatDateTime,
  validateDates,
  generateCalendarView,
  translateErrorMessage,
  checkWeekdayCoverage
};

// 如果直接运行此文件，则执行主函数
if (require.main === module) {
  main();
}
