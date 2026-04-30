const { parseCronExpression, validateDates, generateCalendarView, formatDateTime } = require('./index');

// 测试用例1: 测试用户提到的表达式 */15 0-5 * * 1-5
function testCase1() {
  console.log('\n' + '='.repeat(60));
  console.log('🧪 测试用例 1: 基础表达式测试');
  console.log('='.repeat(60));
  
  const expression = '*/15 0-5 * * 1-5';
  console.log(`\n📌 测试表达式: ${expression}`);
  console.log('📋 表达式含义: 每15分钟，0-5点，周一至周五执行');
  
  const result = parseCronExpression(expression, 10);
  
  if (!result.success) {
    console.log(`❌ 表达式解析失败: ${result.error}`);
    return false;
  }
  
  console.log(`\n✅ 成功计算出 ${result.count} 次执行时间\n`);
  
  // 验证每个时间是否符合预期
  const validation = validateDates(result.nextRuns, {
    allowedWeekdays: [1, 2, 3, 4, 5], // 周一到周五
    startHour: 0,
    endHour: 5
  });
  
  console.log('🔍 验证结果:');
  console.log('─'.repeat(60));
  
  let allValid = true;
  validation.forEach(item => {
    const status = item.valid ? '✅' : '❌';
    console.log(`${status} #${item.index}: ${item.date}`);
    if (!item.valid) {
      allValid = false;
      item.reasons.forEach(reason => {
        console.log(`   ❗ ${reason}`);
      });
    }
  });
  
  console.log(`\n${allValid ? '✅' : '❌'} 测试用例 1 ${allValid ? '通过' : '失败'}`);
  return allValid;
}

// 测试用例2: 复杂的周三、周五特定时段运行的表达式
function testCase2() {
  console.log('\n' + '='.repeat(60));
  console.log('🧪 测试用例 2: 复杂周三、周五特定时段测试');
  console.log('='.repeat(60));
  
  // 复杂表达式: 周三和周五的 10:00-16:00 每 30 分钟执行
  // 格式: 分 时 日 月 星期
  // 0,30 10-16 * * 3,5 表示:
  // - 分钟: 0 和 30 分 (每30分钟)
  // - 小时: 10-16 点 (10:00-16:00)
  // - 日: 任意
  // - 月: 任意
  // - 星期: 3,5 (周三、周五)
  
  const expression = '0,30 10-16 * * 3,5';
  console.log(`\n📌 测试表达式: ${expression}`);
  console.log('📋 表达式含义: 周三、周五的 10:00-16:00 每30分钟执行');
  console.log('   - 分钟: 0分、30分 (每30分钟)');
  console.log('   - 小时: 10-16点');
  console.log('   - 星期: 周三(3)、周五(5)');
  
  const result = parseCronExpression(expression, 10);
  
  if (!result.success) {
    console.log(`❌ 表达式解析失败: ${result.error}`);
    return false;
  }
  
  console.log(`\n✅ 成功计算出 ${result.count} 次执行时间\n`);
  
  // 显示日历视图
  console.log(generateCalendarView(result.nextRuns));
  
  // 验证每个时间是否符合预期
  console.log('🔍 详细验证结果:');
  console.log('─'.repeat(60));
  console.log('  # | 执行时间                          | 星期 | 小时 | 验证状态');
  console.log('─'.repeat(60));
  
  const validation = validateDates(result.nextRuns, {
    allowedWeekdays: [3, 5], // 周三(3)、周五(5)
    startHour: 10,
    endHour: 16
  });
  
  let allValid = true;
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  
  validation.forEach(item => {
    // 从日期字符串中提取信息
    const date = result.nextRuns[item.index - 1];
    const weekday = weekdays[date.getDay()];
    const hour = date.getHours();
    const status = item.valid ? '✅ 通过' : '❌ 失败';
    
    console.log(` ${String(item.index).padStart(2, '0')} | ${item.date.substring(0, 28).padEnd(28)} | ${weekday.padEnd(4)} | ${String(hour).padStart(2, '0')}:00 | ${status}`);
    
    if (!item.valid) {
      allValid = false;
      console.log(`     ❗ ${item.reasons.join(', ')}`);
    }
  });
  
  console.log('\n' + '─'.repeat(60));
  console.log(`📊 统计: 共验证 ${validation.length} 个时间点`);
  console.log(`   ✅ 通过: ${validation.filter(v => v.valid).length} 个`);
  console.log(`   ❌ 失败: ${validation.filter(v => !v.valid).length} 个`);
  
  console.log(`\n${allValid ? '✅' : '❌'} 测试用例 2 ${allValid ? '通过' : '失败'}`);
  
  // 额外检查：确保所有时间点要么是周三要么是周五
  console.log('\n🔍 额外检查: 确认所有时间点都是周三或周五');
  console.log('─'.repeat(60));
  
  let allCorrectWeekday = true;
  result.nextRuns.forEach((date, index) => {
    const weekday = date.getDay();
    const weekdayName = weekdays[weekday];
    const isCorrect = (weekday === 3 || weekday === 5);
    
    if (!isCorrect) {
      allCorrectWeekday = false;
      console.log(`❌ #${index + 1}: ${formatDateTime(date).full} - 错误！应该是周三或周五`);
    } else {
      console.log(`✅ #${index + 1}: ${formatDateTime(date).full}`);
    }
  });
  
  console.log(`\n${allCorrectWeekday ? '✅' : '❌'} 额外检查 ${allCorrectWeekday ? '通过' : '失败'}`);
  
  return allValid && allCorrectWeekday;
}

// 测试用例3: 测试错误的表达式
function testCase3() {
  console.log('\n' + '='.repeat(60));
  console.log('🧪 测试用例 3: 错误表达式测试');
  console.log('='.repeat(60));
  
  const testExpressions = [
    {
      expression: '*/15 0-5**1-5', // 缺少空格
      expected: 'error',
      description: '缺少空格的表达式'
    },
    {
      expression: '*/15 25-30 * * 1-5', // 小时超出范围
      expected: 'error',
      description: '小时范围超出(25-30)'
    },
    {
      expression: '*/15 0-5 * * 8-10', // 星期超出范围
      expected: 'error',
      description: '星期范围超出(8-10)'
    }
  ];
  
  let allTestsPassed = true;
  
  testExpressions.forEach((test, index) => {
    console.log(`\n📌 测试 ${index + 1}: ${test.description}`);
    console.log(`   表达式: "${test.expression}"`);
    
    const result = parseCronExpression(test.expression, 10);
    
    if (test.expected === 'error') {
      if (!result.success) {
        console.log(`✅ 正确识别为错误表达式`);
        console.log(`   错误信息: ${result.error}`);
      } else {
        console.log(`❌ 应该识别为错误表达式但没有`);
        allTestsPassed = false;
      }
    }
  });
  
  console.log(`\n${allTestsPassed ? '✅' : '❌'} 测试用例 3 ${allTestsPassed ? '通过' : '失败'}`);
  return allTestsPassed;
}

// 运行所有测试
function runAllTests() {
  console.log('\n' + '🚀'.repeat(20));
  console.log('🚀           Cron 表达式验证工具测试套件           🚀');
  console.log('🚀'.repeat(20));
  
  const results = [];
  
  results.push({ name: '测试用例 1: 基础表达式测试', passed: testCase1() });
  results.push({ name: '测试用例 2: 复杂周三、周五特定时段测试', passed: testCase2() });
  results.push({ name: '测试用例 3: 错误表达式测试', passed: testCase3() });
  
  // 汇总测试结果
  console.log('\n' + '📋'.repeat(20));
  console.log('📋                    测试结果汇总                    📋');
  console.log('📋'.repeat(20));
  
  let passed = 0;
  let failed = 0;
  
  results.forEach((result, index) => {
    const status = result.passed ? '✅ 通过' : '❌ 失败';
    console.log(`\n${index + 1}. ${result.name}`);
    console.log(`   状态: ${status}`);
    
    if (result.passed) {
      passed++;
    } else {
      failed++;
    }
  });
  
  console.log('\n' + '─'.repeat(60));
  console.log(`📊 总计: ${results.length} 个测试用例`);
  console.log(`   ✅ 通过: ${passed} 个`);
  console.log(`   ❌ 失败: ${failed} 个`);
  
  if (failed === 0) {
    console.log('\n🎉 所有测试用例全部通过！');
    console.log('💡 您可以放心使用此工具验证 Cron 表达式。');
    process.exit(0);
  } else {
    console.log('\n⚠️  有测试用例失败，请检查代码逻辑。');
    process.exit(1);
  }
}

// 运行测试
runAllTests();
