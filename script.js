// 도서 데이터를 저장할 배열
let books = [];
let readingLogs = []; // 독서 활동 로그
let searchQuery = '';
let selectedCategory = '전체';
let readingGoal = 10; // 기본 독서 목표
let currentChartPeriod = 'daily'; // 현재 차트 기간 (daily, weekly, monthly)

// 최초 방문자를 위한 샘플 데이터
const sampleBooks = [
    {
        id: 1,
        title: "데미안",
        author: "헤르만 헤세",
        pages: 240,
        category: "소설",
        coverImage: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?q=80&w=1000&auto=format&fit=crop",
        rating: 5,
        currentPage: 240,
        addedDate: new Date().toLocaleDateString('ko-KR'),
        notes: [
            { id: 101, quote: "새는 알에서 나오려고 투쟁한다. 알은 세계이다.", page: 123, createdDate: new Date().toLocaleDateString('ko-KR') }
        ]
    },
    {
        id: 2,
        title: "클린 코드",
        author: "로버트 C. 마틴",
        pages: 584,
        category: "기술/IT",
        coverImage: "https://images.unsplash.com/photo-1516259762381-22954d7d3ad2?q=80&w=1000&auto=format&fit=crop",
        rating: 4,
        currentPage: 150,
        addedDate: new Date().toLocaleDateString('ko-KR'),
        notes: []
    },
    {
        id: 3,
        title: "아주 작은 습관의 힘",
        author: "제임스 클리어",
        pages: 334,
        category: "자기계발",
        coverImage: "https://images.unsplash.com/photo-1589998059171-988d887df646?q=80&w=1000&auto=format&fit=crop",
        rating: 0,
        currentPage: 0,
        addedDate: new Date().toLocaleDateString('ko-KR'),
        notes: []
    }
];

// 페이지 로드 시 로컬 스토리지에서 데이터 불러오기
document.addEventListener('DOMContentLoaded', () => {
    loadBooksFromStorage();
    renderBookList();
    updateStatistics();
    renderChart(); // 차트 그리기

    // 검색 이벤트 리스너
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            searchQuery = e.target.value.toLowerCase().trim();
            renderBookList();
        });
    }

    // 카테고리 필터 이벤트 리스너
    const categoryBtns = document.querySelectorAll('.category-btn');
    categoryBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // 모든 버튼에서 active 클래스 제거
            categoryBtns.forEach(b => b.classList.remove('active'));
            // 클릭된 버튼에 active 클래스 추가
            btn.classList.add('active');
            // 선택된 카테고리 업데이트
            selectedCategory = btn.dataset.category;
            renderBookList();
        });
    });

    // 편집 폼 제출 이벤트 리스너
    const editBookForm = document.getElementById('editBookForm');
    if (editBookForm) {
        editBookForm.addEventListener('submit', updateBookInfo);
    }
    
    // 도서 추가 폼 제출 이벤트 리스너 (모달)
    const addBookForm = document.getElementById('addBookForm');
    if (addBookForm) {
        addBookForm.addEventListener('submit', handleAddBookSubmit);
    }

    // 별점 선택 이벤트 초기화
    setupStarRating('starRatingNew', 'newBookRating'); // 새 도서 추가 모달용
    setupStarRating('starRatingAdd', 'bookRating'); // (구버전 호환용, 필요시 삭제 가능)
    setupStarRating('starRatingEdit', 'editBookRating');
});

// 별점 기능 설정 함수
function setupStarRating(containerId, inputId) {
    const container = document.getElementById(containerId);
    const input = document.getElementById(inputId);
    if (!container || !input) return;

    const stars = container.querySelectorAll('.star');

    stars.forEach(star => {
        star.addEventListener('click', () => {
            const value = parseInt(star.dataset.value);
            input.value = value;
            updateStarVisuals(container, value);
        });
    });
}

// 별점 시각적 업데이트
function updateStarVisuals(container, value) {
    const stars = container.querySelectorAll('.star');
    stars.forEach(s => {
        if (parseInt(s.dataset.value) <= value) {
            s.classList.add('selected');
        } else {
            s.classList.remove('selected');
        }
    });
}

// 도서 추가 모달 열기
function openAddBookModal() {
    const modal = document.getElementById('addBookModal');
    if (modal) {
        modal.classList.add('active');
        // 폼 초기화
        document.getElementById('addBookForm').reset();
        document.getElementById('newBookRating').value = '0';
        updateStarVisuals(document.getElementById('starRatingNew'), 0);
    }
}

// 도서 추가 모달 닫기
function closeAddBookModal() {
    const modal = document.getElementById('addBookModal');
    if (modal) {
        modal.classList.remove('active');
    }
}

// 도서 추가 폼 제출 처리
function handleAddBookSubmit(e) {
    e.preventDefault();
    
    const titleInput = document.getElementById('newBookTitle');
    const authorInput = document.getElementById('newBookAuthor');
    const pagesInput = document.getElementById('newBookPages');
    const categoryInput = document.getElementById('newBookCategory');
    const coverInput = document.getElementById('newBookCover');
    const ratingInput = document.getElementById('newBookRating');

    const title = titleInput.value.trim();
    const author = authorInput.value.trim();
    const pages = parseInt(pagesInput.value);
    const category = categoryInput.value;
    const coverImage = coverInput.value.trim();
    const rating = parseInt(ratingInput.value) || 0;

    if (!title || !pages || pages < 1) {
        alert('도서명과 페이지 수를 올바르게 입력해주세요.');
        return;
    }

    // 새 도서 객체 생성
    const newBook = {
        id: Date.now(),
        title: title,
        author: author,
        pages: pages,
        category: category,
        coverImage: coverImage || '',
        rating: rating,
        currentPage: 0,
        addedDate: new Date().toLocaleDateString('ko-KR'),
        notes: []
    };

    // 배열에 추가
    books.unshift(newBook);

    // 로컬 스토리지에 저장
    saveBooksToStorage();

    // 화면 업데이트
    renderBookList();
    updateStatistics();

    // 모달 닫기
    closeAddBookModal();
}

/* 
// 구 버전 팝업 관련 코드 및 도서 추가 함수 삭제/주석 처리됨
*/

// 도서 삭제 함수
function deleteBook(id) {
    books = books.filter(book => book.id !== id);
    saveBooksToStorage();
    renderBookList();
    updateStatistics();
}

// 통계 업데이트 함수
function updateStatistics() {
    const totalBooks = books.length;
    const completedBooks = books.filter(book => {
        const currentPage = book.currentPage || 0;
        return currentPage >= book.pages;
    }).length;
    const readingBooks = books.filter(book => {
        const currentPage = book.currentPage || 0;
        return currentPage > 0 && currentPage < book.pages;
    }).length;

    // 전체 진행률 계산
    let totalProgress = 0;
    let totalReadPages = 0; // 총 읽은 페이지 수 변수 추가

    if (totalBooks > 0) {
        const totalPagesRead = books.reduce((sum, book) => {
            const currentPage = book.currentPage || 0;
            totalReadPages += currentPage; // 총 읽은 페이지 수 계산
            return sum + currentPage;
        }, 0);
        const totalPages = books.reduce((sum, book) => sum + book.pages, 0);
        totalProgress = totalPages > 0 ? (totalPagesRead / totalPages * 100).toFixed(1) : 0;
    }

    // DOM 업데이트
    const totalBooksEl = document.getElementById('totalBooks');
    const completedBooksEl = document.getElementById('completedBooks');
    const readingBooksEl = document.getElementById('readingBooks');
    const totalProgressEl = document.getElementById('totalProgress');
    const totalReadPagesEl = document.getElementById('totalReadPages'); // 새로운 요소 참조
    
    // 독서 목표 업데이트
    const goalProgressEl = document.getElementById('goalProgress');
    const goalPercentEl = document.getElementById('goalPercent');
    const goalBarFill = document.getElementById('goalBarFill');

    if (totalBooksEl) totalBooksEl.textContent = totalBooks;
    if (completedBooksEl) completedBooksEl.textContent = completedBooks;
    if (readingBooksEl) readingBooksEl.textContent = readingBooks;
    if (totalProgressEl) totalProgressEl.textContent = `${totalProgress}%`;
    if (totalReadPagesEl) totalReadPagesEl.textContent = totalReadPages.toLocaleString(); // 총 읽은 페이지 업데이트

    if (goalProgressEl && goalBarFill) {
        goalProgressEl.textContent = `${completedBooks} / ${readingGoal}`;
        
        let percent = 0;
        if (readingGoal > 0) {
            percent = Math.min((completedBooks / readingGoal) * 100, 100).toFixed(0);
        }
        
        goalPercentEl.textContent = `${percent}%`;
        goalBarFill.style.width = `${percent}%`;
    }
}

// 독서 목표 설정 함수
function editGoal() {
    const input = prompt(`올해의 독서 목표 권수를 입력하세요.\n(현재 목표: ${readingGoal}권)`, readingGoal);
    
    if (input === null) return; // 취소

    const newGoal = parseInt(input);
    
    if (isNaN(newGoal) || newGoal < 1) {
        alert('1 이상의 올바른 숫자를 입력해주세요.');
        return;
    }

    readingGoal = newGoal;
    saveBooksToStorage(); // 목표 저장
    updateStatistics(); // 화면 갱신
    alert(`독서 목표가 ${readingGoal}권으로 설정되었습니다! 화이팅! 💪`);
}


// 도서 목록 렌더링
function renderBookList() {
    const bookList = document.getElementById('bookList');

    // 검색 및 카테고리 필터링
    let filteredBooks = books;

    // 카테고리 필터링
    if (selectedCategory !== '전체') {
        filteredBooks = filteredBooks.filter(book =>
            (book.category || '기타') === selectedCategory
        );
    }

    // 검색 필터링
    if (searchQuery) {
        filteredBooks = filteredBooks.filter(book =>
            book.title.toLowerCase().includes(searchQuery) || 
            (book.author && book.author.toLowerCase().includes(searchQuery)) // 작가 검색 추가
        );
    }

    // 검색 결과 카운트 업데이트
    const searchCount = document.getElementById('searchCount');
    if (searchCount) {
        if (searchQuery && filteredBooks.length > 0) {
            searchCount.textContent = `${filteredBooks.length}권 찾음`;
            searchCount.style.display = 'block';
        } else if (searchQuery && filteredBooks.length === 0) {
            searchCount.textContent = '검색 결과 없음';
            searchCount.style.display = 'block';
        } else {
            searchCount.style.display = 'none';
        }
    }

    if (books.length === 0) {
        bookList.innerHTML = '<p class="empty-message">아직 등록된 도서가 없습니다.</p>';
        return;
    }

    if (filteredBooks.length === 0 && (searchQuery || selectedCategory !== '전체')) {
        bookList.innerHTML = '<p class="empty-message">검색 결과가 없습니다.</p>';
        return;
    }

    bookList.innerHTML = filteredBooks.map(book => {
        const currentPage = book.currentPage || 0;
        const progressPercent = (currentPage / book.pages * 100).toFixed(1);
        const isCompleted = currentPage >= book.pages;

        const notesCount = (book.notes && book.notes.length) || 0;
        const category = book.category || '기타';
        const rating = book.rating || 0; // 평점 가져오기
        const author = book.author ? escapeHtml(book.author) : ''; // 작가 정보

        // 표지 이미지 처리
        const coverImage = book.coverImage;
        const defaultGradients = [
            'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
            'linear-gradient(135deg, #fa709a 0%, #fee140 100%)'
        ];
        const gradientIndex = book.id % defaultGradients.length;
        const coverStyle = coverImage
            ? `background-image: url('${escapeHtml(coverImage)}'); background-size: cover; background-position: center;`
            : `background: ${defaultGradients[gradientIndex]};`;

        return `
            <div class="book-item ${isCompleted ? 'completed' : ''}" onclick="openEditModal(${book.id})">
                <div class="book-cover" style="${coverStyle}">
                    ${!coverImage ? `<div class="book-cover-placeholder">📚</div>` : ''}
                </div>
                <div class="book-info">
                    <div class="book-name">
                        ${isCompleted ? '<span class="check-icon">✓</span>' : ''}
                        <span>${escapeHtml(book.title)}</span>
                        <span class="category-badge">${category}</span>
                        ${notesCount > 0 ? `<span class="notes-badge">${notesCount}</span>` : ''}
                    </div>
                    ${author ? `<div class="book-author">${author}</div>` : ''}
                    <div class="book-rating">${getStarRatingHtml(rating)}</div>
                    <div class="book-progress">
                        <span class="progress-text">${currentPage.toLocaleString()} / ${book.pages.toLocaleString()}페이지</span>
                        <span class="progress-percent">${progressPercent}%</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${progressPercent}%"></div>
                    </div>
                </div>
                <div class="book-actions">
                    <button class="note-btn" onclick="event.stopPropagation(); openNoteModal(${book.id})">메모</button>
                    <button class="update-btn" onclick="event.stopPropagation(); openUpdateModal(${book.id})">업데이트</button>
                    <button class="delete-btn" onclick="event.stopPropagation(); deleteBook(${book.id})">삭제</button>
                </div>
            </div >
    `;
    }).join('');
}

// 별점 HTML 생성 헬퍼 함수
function getStarRatingHtml(rating) {
    if (!rating || rating === 0) return '';
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        stars += i <= rating ? '★' : '☆';
    }
    return stars;
}

// 로컬 스토리지에 저장
function saveBooksToStorage() {
    localStorage.setItem('books', JSON.stringify(books));
    localStorage.setItem('readingGoal', readingGoal.toString());
    localStorage.setItem('readingLogs', JSON.stringify(readingLogs));
}

// 로컬 스토리지에서 불러오기
function loadBooksFromStorage() {
    const stored = localStorage.getItem('books');
    const isFirstVisit = localStorage.getItem('isFirstVisit') === null;

    if (stored) {
        books = JSON.parse(stored);
    } else if (isFirstVisit) {
        // 최초 방문이고 데이터가 없는 경우 샘플 데이터 로드
        books = sampleBooks;
        localStorage.setItem('isFirstVisit', 'false');
        saveBooksToStorage();
    }

    const storedGoal = localStorage.getItem('readingGoal');
    if (storedGoal) {
        readingGoal = parseInt(storedGoal);
    }
    const storedLogs = localStorage.getItem('readingLogs');
    if (storedLogs) {
        readingLogs = JSON.parse(storedLogs);
    }
}

// HTML 이스케이프 (XSS 방지)
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// 성공 메시지 표시
function showSuccessMessage() {
    const btn = document.getElementById('addBookBtn');
    const originalText = btn.innerHTML;

    btn.innerHTML = '<span class="btn-icon">✓</span><span class="btn-text">추가 완료!</span>';
    btn.style.background = 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)';

    setTimeout(() => {
        btn.innerHTML = originalText;
        btn.style.background = '';
    }, 1500);
}

// 업데이트 모달 열기
function openUpdateModal(id) {
    const book = books.find(b => b.id === id);
    if (!book) return;

    const currentPage = book.currentPage || 0;
    const pagesRead = prompt(
        `"${book.title}"\n오늘 읽은 페이지 수를 입력하세요\n(현재: ${currentPage} / ${book.pages}페이지)`
    );

    if (pagesRead === null) return; // 취소

    const pagesReadNum = parseInt(pagesRead);
    if (isNaN(pagesReadNum) || pagesReadNum < 0) {
        alert('올바른 페이지 수를 입력해주세요.');
        return;
    }

    const newPage = currentPage + pagesReadNum;
    if (newPage > book.pages) {
        alert(`읽은 페이지를 더하면 총 페이지(${book.pages})를 초과합니다.\n현재 ${currentPage}페이지에서 최대 ${book.pages - currentPage}페이지까지 추가할 수 있습니다.`);
        return;
    }

    updateBookProgress(id, newPage);
}

// 도서 진행 상황 업데이트
function updateBookProgress(id, currentPage) {
    const book = books.find(b => b.id === id);
    if (!book) return;

    // 로그 기록 (페이지가 늘어난 경우에만)
    if (currentPage > book.currentPage) {
        const delta = currentPage - book.currentPage;
        const today = new Date().toISOString().split('T')[0];
        
        // 같은 날짜, 같은 책의 로그가 있으면 합치기
        const existingLog = readingLogs.find(log => log.date === today && log.bookId === id);
        
        if (existingLog) {
            existingLog.pages += delta;
        } else {
            readingLogs.push({
                date: today,
                pages: delta,
                bookId: id
            });
        }
    }

    book.currentPage = currentPage;
    saveBooksToStorage();
    renderBookList();
    updateStatistics();
    renderChart(); // 차트 업데이트

    // 완독 축하 메시지
    if (currentPage >= book.pages) {
        setTimeout(() => {
            alert(`🎉 축하합니다! "${book.title}"을(를) 완독하셨습니다!`);
        }, 100);
    }
}

// 메모 기능
let currentBookId = null;

// 메모 모달 열기
function openNoteModal(bookId) {
    const book = books.find(b => b.id === bookId);
    if (!book) return;

    currentBookId = bookId;

    // 모달 제목 설정
    const modalTitle = document.getElementById('modalBookTitle');
    modalTitle.textContent = `"${book.title}" 메모`;

    // 모달 표시
    const modal = document.getElementById('noteModal');
    modal.classList.add('active');

    // 입력 필드 초기화
    document.getElementById('noteQuote').value = '';
    document.getElementById('notePage').value = '';

    // 메모 목록 렌더링
    renderNotes(bookId);
}

// 메모 모달 닫기
function closeNoteModal() {
    const modal = document.getElementById('noteModal');
    modal.classList.remove('active');
    currentBookId = null;
}

// 메모 추가
function addNote() {
    if (!currentBookId) return;

    const book = books.find(b => b.id === currentBookId);
    if (!book) return;

    const quoteInput = document.getElementById('noteQuote');
    const pageInput = document.getElementById('notePage');

    const quote = quoteInput.value.trim();
    const page = parseInt(pageInput.value);

    if (!quote) {
        alert('문구를 입력해주세요.');
        quoteInput.focus();
        return;
    }

    if (!page || page < 1) {
        alert('페이지 번호를 입력해주세요.');
        pageInput.focus();
        return;
    }

    // 메모 객체 생성
    const newNote = {
        id: Date.now(),
        quote: quote,
        page: page,
        createdDate: new Date().toLocaleDateString('ko-KR')
    };

    // notes 배열이 없으면 생성
    if (!book.notes) {
        book.notes = [];
    }

    // 메모 추가 (최신순)
    book.notes.unshift(newNote);

    // 저장
    saveBooksToStorage();

    // 입력 필드 초기화
    quoteInput.value = '';
    pageInput.value = '';
    quoteInput.focus();

    // 메모 목록 다시 렌더링
    renderNotes(currentBookId);

    // 도서 목록도 업데이트 (배지 업데이트를 위해)
    renderBookList();
}

// 메모 삭제
function deleteNote(bookId, noteId) {
    const book = books.find(b => b.id === bookId);
    if (!book || !book.notes) return;

    if (!confirm('이 메모를 삭제하시겠습니까?')) return;

    book.notes = book.notes.filter(note => note.id !== noteId);
    saveBooksToStorage();
    renderNotes(bookId);
    renderBookList(); // 배지 업데이트
}

// 메모 목록 렌더링
function renderNotes(bookId) {
    const book = books.find(b => b.id === bookId);
    if (!book) return;

    const notesList = document.getElementById('notesList');

    if (!book.notes || book.notes.length === 0) {
        notesList.innerHTML = '<p class="empty-message">아직 저장된 메모가 없습니다.</p>';
        return;
    }

    notesList.innerHTML = book.notes.map(note => `
        <div class="note-card">
            <div class="note-header">
                <span class="note-page">📖 ${note.page}페이지</span>
                <span class="note-date">${note.createdDate}</span>
            </div>
            <div class="note-quote">"${escapeHtml(note.quote)}"</div>
            <button class="note-delete" onclick="deleteNote(${bookId}, ${note.id})">삭제</button>
        </div>
    `).join('');
}

// 책 편집 기능
let currentEditBookId = null;

// 편집 모달 열기
function openEditModal(bookId) {
    const book = books.find(b => b.id === bookId);
    if (!book) return;

    currentEditBookId = bookId;

    // 폼 필드 채우기
    document.getElementById('editBookTitle').value = book.title;
    document.getElementById('editBookAuthor').value = book.author || ''; // 작가 불러오기
    document.getElementById('editBookPages').value = book.pages;
    document.getElementById('editBookCategory').value = book.category || '기타';
    document.getElementById('editBookCover').value = book.coverImage || '';

    // 별점 채우기
    const rating = book.rating || 0;
    document.getElementById('editBookRating').value = rating;
    updateStarVisuals(document.getElementById('starRatingEdit'), rating);

    // 모달 표시
    const modal = document.getElementById('editModal');
    modal.classList.add('active');
}

// 편집 모달 닫기
function closeEditModal() {
    const modal = document.getElementById('editModal');
    modal.classList.remove('active');
    currentEditBookId = null;
}

// 책 정보 업데이트
function updateBookInfo(e) {
    e.preventDefault();

    if (!currentEditBookId) return;

    const book = books.find(b => b.id === currentEditBookId);
    if (!book) return;

    const newTitle = document.getElementById('editBookTitle').value.trim();
    const newAuthor = document.getElementById('editBookAuthor').value.trim(); // 작가 값
    const newPages = parseInt(document.getElementById('editBookPages').value);
    const newCategory = document.getElementById('editBookCategory').value;
    const newCover = document.getElementById('editBookCover').value.trim();
    const newRating = parseInt(document.getElementById('editBookRating').value) || 0;

    if (!newTitle || newPages < 1) {
        alert('도서명과 페이지 수를 올바르게 입력해주세요.');
        return;
    }

    // 업데이트
    book.title = newTitle;
    book.author = newAuthor; // 작가 업데이트
    book.pages = newPages;
    book.category = newCategory;
    book.coverImage = newCover;
    book.rating = newRating; // 별점 업데이트

    // 현재 페이지가 총 페이지를 초과하면 조정
    if (book.currentPage > book.pages) {
        book.currentPage = book.pages;
    }

    saveBooksToStorage();
    renderBookList();
    updateStatistics();
    closeEditModal();
}

// ==========================================
// 독서 활동 차트 기능
// ==========================================

function changeChartPeriod(period) {
    currentChartPeriod = period;
    
    // 탭 스타일 업데이트
    document.querySelectorAll('.chart-tab').forEach(tab => {
        tab.classList.remove('active');
        if (tab.innerText === (period === 'daily' ? '일간' : period === 'weekly' ? '주간' : '월간')) {
            tab.classList.add('active');
        }
    });

    renderChart();
}

function renderChart() {
    const container = document.getElementById('readingChart');
    if (!container) return;

    let data = [];
    const today = new Date();

    if (currentChartPeriod === 'daily') {
        // 최근 7일
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(today.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];
            
            // 해당 날짜의 총 페이지 수 계산
            const totalPages = readingLogs
                .filter(log => log.date === dateStr)
                .reduce((sum, log) => sum + log.pages, 0);

            data.push({ label: formatDateLabel(d, 'daily'), value: totalPages });
        }
    } else if (currentChartPeriod === 'weekly') {
        // 최근 4주
        for (let i = 3; i >= 0; i--) {
            // 주의 시작일 계산 (일요일 기준)
            const d = new Date(today);
            d.setDate(today.getDate() - (i * 7));
            const day = d.getDay();
            const diff = d.getDate() - day; // 주의 일요일
            const sunday = new Date(d.setDate(diff));
            const saturday = new Date(d.setDate(diff + 6)); // 주의 토요일
            
            const startStr = sunday.toISOString().split('T')[0];
            const endStr = saturday.toISOString().split('T')[0];

            // 해당 주간의 총 페이지 수 계산
            const totalPages = readingLogs
                .filter(log => log.date >= startStr && log.date <= endStr)
                .reduce((sum, log) => sum + log.pages, 0);

            data.push({ label: formatDateLabel(sunday, 'weekly'), value: totalPages });
        }
    } else if (currentChartPeriod === 'monthly') {
        // 최근 6개월
        for (let i = 5; i >= 0; i--) {
            const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
            const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            
            // 해당 월의 총 페이지 수 계산
            const totalPages = readingLogs
                .filter(log => log.date.startsWith(yearMonth))
                .reduce((sum, log) => sum + log.pages, 0);

            data.push({ label: formatDateLabel(d, 'monthly'), value: totalPages });
        }
    }

    // 그래프 그리기
    const maxValue = Math.max(...data.map(d => d.value), 10); // 최소값 10으로 설정하여 0일 때도 그래프 틀 유지
    
    if (data.every(d => d.value === 0)) {
         container.innerHTML = '<div class="chart-placeholder">아직 기록된 독서 데이터가 없습니다. <br>오늘 독서를 시작하고 업데이트해보세요!</div>';
         return;
    }

    container.innerHTML = data.map(item => {
        const heightPercent = (item.value / maxValue) * 80; // 최대 높이의 80%까지만 사용
        return `
            <div class="bar-column">
                <div class="bar-value">${item.value > 0 ? item.value : ''}</div>
                <div class="bar-stick" style="height: ${Math.max(heightPercent, 2)}%"></div>
                <div class="bar-label">${item.label}</div>
            </div>
        `;
    }).join('');
}

function formatDateLabel(date, type) {
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    if (type === 'daily') {
        return `${date.getMonth() + 1}/${date.getDate()}(${days[date.getDay()]})`;
    } else if (type === 'weekly') {
        return `${date.getMonth() + 1}월 ${Math.ceil(date.getDate() / 7)}주`;
    } else if (type === 'monthly') {
        return `${date.getMonth() + 1}월`;
    }
    return '';
}


// 모달 외부 클릭 시 닫기
window.addEventListener('click', (e) => {
    const noteModal = document.getElementById('noteModal');
    const editModal = document.getElementById('editModal');

    if (e.target === noteModal) {
        closeNoteModal();
    }
    if (e.target === editModal) {
        closeEditModal();
    }
});

// ESC 키로 모달 닫기
window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeNoteModal();
        closeEditModal();
    }
});

// ==========================================
// 데이터 백업 및 복구 기능
// ==========================================

const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importInput = document.getElementById('importInput');

// 1. 데이터 백업 (내보내기)
if (exportBtn) {
    exportBtn.addEventListener('click', () => {
        if (books.length === 0 && readingLogs.length === 0) {
            alert('백업할 데이터가 없습니다.');
            return;
        }

        // 전체 데이터 구조화
        const backupData = {
            books: books,
            readingGoal: readingGoal,
            readingLogs: readingLogs,
            version: '1.1',
            exportDate: new Date().toISOString()
        };

        const dataStr = JSON.stringify(backupData, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

        // 파일명 생성 (날짜 포함)
        const date = new Date();
        const dateStr = date.getFullYear() +
            String(date.getMonth() + 1).padStart(2, '0') +
            String(date.getDate()).padStart(2, '0');
        const fileName = `book_manage_full_backup_${dateStr}.json`;

        // 다운로드 링크 생성 및 클릭
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', fileName);
        linkElement.click();
    });
}

// 2. 데이터 복구 (가져오기) - 버튼 클릭 시 파일 입력창 열기
if (importBtn && importInput) {
    importBtn.addEventListener('click', () => {
        importInput.click();
    });

    // 파일 선택 시 처리
    importInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();

        reader.onload = (event) => {
            try {
                const importedData = JSON.parse(event.target.result);
                let newBooks = [];
                let newGoal = readingGoal;
                let newLogs = [];

                // 1. 데이터 형식 판별
                if (Array.isArray(importedData)) {
                    // 구버전 백업 (배열 형태)
                    newBooks = importedData;
                } else if (importedData.books && Array.isArray(importedData.books)) {
                    // 신버전 백업 (객체 형태)
                    newBooks = importedData.books;
                    if (importedData.readingGoal) newGoal = importedData.readingGoal;
                    if (importedData.readingLogs) newLogs = importedData.readingLogs;
                } else {
                    throw new Error('지원하지 않는 파일 형식입니다.');
                }

                // 2. 데이터 유효성 검사
                if (newBooks.length > 0 && !newBooks[0].hasOwnProperty('title')) {
                    throw new Error('도서 데이터가 올바르지 않습니다.');
                }

                // 3. 확인 대화상자
                const message = `도서 ${newBooks.length}권과 ${newLogs.length}개의 활동 로그를 불러오시겠습니까?\n주의: 현재 데이터는 모두 삭제되고 백업 파일 내용으로 교체됩니다.`;
                
                if (confirm(message)) {
                    books = newBooks;
                    readingGoal = newGoal;
                    readingLogs = newLogs;
                    
                    saveBooksToStorage();
                    renderBookList();
                    updateStatistics();
                    renderChart();
                    
                    alert('데이터가 완벽하게 복구되었습니다!');
                }
            } catch (error) {
                console.error('Import Error:', error);
                alert('파일을 읽는 중 오류가 발생했습니다.\n올바른 백업 파일인지 확인해주세요.');
            }
            // 입력 초기화
            importInput.value = '';
        };

        reader.readAsText(file);
    });
}

