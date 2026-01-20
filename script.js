// 도서 데이터를 저장할 배열
let books = [];
let searchQuery = '';
let selectedCategory = '전체';

// 페이지 로드 시 로컬 스토리지에서 데이터 불러오기
document.addEventListener('DOMContentLoaded', () => {
    loadBooksFromStorage();
    renderBookList();
    updateStatistics();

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
});

// 폼 제출 이벤트 리스너
const bookForm = document.getElementById('bookForm');
bookForm.addEventListener('submit', (e) => {
    e.preventDefault();
    addBook();
});

// 도서 추가 함수
function addBook() {
    const titleInput = document.getElementById('bookTitle');
    const pagesInput = document.getElementById('bookPages');
    const categoryInput = document.getElementById('bookCategory');
    const coverInput = document.getElementById('bookCover');

    const title = titleInput.value.trim();
    const pages = parseInt(pagesInput.value);
    const category = categoryInput.value;
    const coverImage = coverInput.value.trim();

    if (!title || !pages || pages < 1) {
        alert('도서명과 페이지 수를 올바르게 입력해주세요.');
        return;
    }

    // 새 도서 객체 생성
    const newBook = {
        id: Date.now(),
        title: title,
        pages: pages,
        category: category,
        coverImage: coverImage || '',
        currentPage: 0,
        addedDate: new Date().toLocaleDateString('ko-KR'),
        notes: [] // 독서 메모 배열
    };

    // 배열에 추가
    books.unshift(newBook);

    // 로컬 스토리지에 저장
    saveBooksToStorage();

    // 화면 업데이트
    renderBookList();
    updateStatistics();

    // 폼 초기화
    titleInput.value = '';
    pagesInput.value = '';
    categoryInput.value = '기타';
    coverInput.value = '';
    titleInput.focus();

    // 성공 피드백
    showSuccessMessage();
}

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

    if (totalBooksEl) totalBooksEl.textContent = totalBooks;
    if (completedBooksEl) completedBooksEl.textContent = completedBooks;
    if (readingBooksEl) readingBooksEl.textContent = readingBooks;
    if (totalProgressEl) totalProgressEl.textContent = `${totalProgress}%`;
    if (totalReadPagesEl) totalReadPagesEl.textContent = totalReadPages.toLocaleString(); // 총 읽은 페이지 업데이트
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
            book.title.toLowerCase().includes(searchQuery)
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

// 로컬 스토리지에 저장
function saveBooksToStorage() {
    localStorage.setItem('books', JSON.stringify(books));
}

// 로컬 스토리지에서 불러오기
function loadBooksFromStorage() {
    const stored = localStorage.getItem('books');
    if (stored) {
        books = JSON.parse(stored);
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

    book.currentPage = currentPage;
    saveBooksToStorage();
    renderBookList();
    updateStatistics();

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
    document.getElementById('editBookPages').value = book.pages;
    document.getElementById('editBookCategory').value = book.category || '기타';
    document.getElementById('editBookCover').value = book.coverImage || '';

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
    const newPages = parseInt(document.getElementById('editBookPages').value);
    const newCategory = document.getElementById('editBookCategory').value;
    const newCover = document.getElementById('editBookCover').value.trim();

    if (!newTitle || newPages < 1) {
        alert('도서명과 페이지 수를 올바르게 입력해주세요.');
        return;
    }

    // 업데이트
    book.title = newTitle;
    book.pages = newPages;
    book.category = newCategory;
    book.coverImage = newCover;

    // 현재 페이지가 총 페이지를 초과하면 조정
    if (book.currentPage > book.pages) {
        book.currentPage = book.pages;
    }

    saveBooksToStorage();
    renderBookList();
    updateStatistics();
    closeEditModal();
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
        if (books.length === 0) {
            alert('백업할 데이터가 없습니다.');
            return;
        }

        // 데이터 준비
        const dataStr = JSON.stringify(books, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

        // 파일명 생성 (날짜 포함)
        const date = new Date();
        const dateStr = date.getFullYear() +
            String(date.getMonth() + 1).padStart(2, '0') +
            String(date.getDate()).padStart(2, '0');
        const fileName = `book_manage_backup_${dateStr}.json`;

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
                const importedBooks = JSON.parse(event.target.result);

                // 데이터 유효성 검사 (간단하게 배열인지, 필수 필드가 있는지 확인)
                if (!Array.isArray(importedBooks)) {
                    throw new Error('잘못된 데이터 형식입니다.');
                }

                if (importedBooks.length > 0 && !importedBooks[0].hasOwnProperty('title')) {
                    throw new Error('도서 데이터가 올바르지 않습니다.');
                }

                // 확인 대화상자
                if (confirm(`총 ${importedBooks.length}권의 도서 데이터를 불러오시겠습니까?\n주의: 현재 저장된 데이터는 모두 삭제되고 백업 파일 내용으로 대체됩니다.`)) {
                    books = importedBooks;
                    saveBooksToStorage();
                    renderBookList();
                    updateStatistics();
                    alert('데이터 복구가 완료되었습니다!');
                }
            } catch (error) {
                console.error('Import Error:', error);
                alert('파일을 읽는 중 오류가 발생했습니다.\n올바른 백업 파일인지 확인해주세요.');
            }
            // 입력 초기화 (같은 파일을 다시 선택할 수 있도록)
            importInput.value = '';
        };

        reader.readAsText(file);
    });
}

